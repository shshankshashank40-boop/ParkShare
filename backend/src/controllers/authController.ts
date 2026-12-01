import { Response } from 'express';
import crypto from 'crypto';
import { User, UserRole } from '../models/User.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';
import { AuditLog } from '../models/AuditLog.js';
import { config } from '../config/env.js';
import {
  computeEffectivePermissions,
  normalizeRole,
  normalizeRoles,
  PUBLIC_REGISTRATION_ROLES,
  ROLE_DASHBOARD_ROUTES,
  ROLES,
} from '../config/rbac.js';

function formatAuthPayload(user: any) {
  const userObj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete userObj.password;
  delete userObj.resetPasswordToken;
  delete userObj.resetPasswordExpires;

  const roles = normalizeRoles(userObj.roles);
  const activeRole = normalizeRole(userObj.activeRole) || roles[0] || ROLES.DRIVER;
  const effectivePermissions = computeEffectivePermissions(activeRole, userObj.permissionOverrides);

  return {
    user: {
      ...userObj,
      roles,
      activeRole,
    },
    effectivePermissions,
    dashboardRoute: ROLE_DASHBOARD_ROUTES[activeRole],
  };
}

export const register = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, password, phone, roles, activeRole } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return sendError(res, 'Email already registered. Please log in.', 409);
    }

    // Strict check: Public registration only allows DRIVER and PARKING_OWNER
    const requestedRoles = Array.isArray(roles) ? roles : activeRole ? [activeRole] : [];
    const normalizedRequested = normalizeRoles(requestedRoles);

    if (requestedRoles.length > 0 && normalizedRequested.length !== requestedRoles.length) {
      return sendError(res, 'Invalid role requested during registration.', 400);
    }

    const hasPrivilegedAttempt = normalizedRequested.some(
      (r) => !PUBLIC_REGISTRATION_ROLES.includes(r)
    );
    if (hasPrivilegedAttempt) {
      return sendError(
        res,
        'Forbidden. Privileged roles (ADMIN, CORPORATE_MANAGER, SECURITY_GUARD) cannot be assigned via public registration.',
        403
      );
    }

    const requestedActive = activeRole ? normalizeRole(activeRole) : null;
    if (activeRole && (!requestedActive || !PUBLIC_REGISTRATION_ROLES.includes(requestedActive))) {
      return sendError(
        res,
        'Forbidden. Selected active role is not permitted for public registration.',
        403
      );
    }

    const assignedRoles: UserRole[] =
      normalizedRequested.length > 0
        ? Array.from(new Set(normalizedRequested))
        : [requestedActive || ROLES.DRIVER];
    const initialActiveRole: UserRole =
      requestedActive && assignedRoles.includes(requestedActive)
        ? requestedActive
        : assignedRoles[0];

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phone,
      roles: assignedRoles,
      activeRole: initialActiveRole,
      accountStatus: 'active',
      verificationStatus: 'verified',
      tokenVersion: 0,
    });

    const token = signToken({
      userId: user._id.toString(),
      email: user.email,
      roles: user.roles,
      activeRole: user.activeRole,
      tokenVersion: user.tokenVersion,
    });

    setAuthCookie(res, token);

    await AuditLog.create({
      userId: user._id,
      action: 'USER_REGISTER',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: { email: user.email, roles: user.roles, activeRole: user.activeRole },
    });

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Registration successful',
      data: { ...formatAuthPayload(user), token },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Registration failed', 500);
  }
};

export const login = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return sendError(res, 'Invalid email or password', 401);
    }

    if (user.accountStatus && user.accountStatus !== 'active') {
      return sendError(res, `Account is ${user.accountStatus}. Please contact support.`, 403);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const normalizedRoles = normalizeRoles(user.roles as unknown as string[]);
    const normalizedActive = normalizeRole(user.activeRole as unknown as string) || normalizedRoles[0];

    if (!normalizedActive || !normalizedRoles.includes(normalizedActive)) {
      return sendError(res, 'No active authorized role assigned to this account.', 403);
    }

    user.roles = normalizedRoles;
    user.activeRole = normalizedActive;

    const token = signToken({
      userId: user._id.toString(),
      email: user.email,
      roles: normalizedRoles,
      activeRole: normalizedActive,
      tokenVersion: user.tokenVersion ?? 0,
    });

    setAuthCookie(res, token);

    await AuditLog.create({
      userId: user._id,
      action: 'USER_LOGIN',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return sendResponse({
      res,
      message: 'Login successful',
      data: { ...formatAuthPayload(user), token },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Login failed', 500);
  }
};

export const logout = async (req: AuthenticatedRequest, res: Response) => {
  try {
    clearAuthCookie(res);
    if (req.user) {
      await AuditLog.create({
        userId: req.user._id,
        action: 'USER_LOGOUT',
        resource: 'User',
        resourceId: req.user._id.toString(),
      });
    }
    return sendResponse({ res, message: 'Logged out successfully' });
  } catch {
    return sendError(res, 'Logout failed', 500);
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return sendError(res, 'Not authenticated', 401);
    }
    return sendResponse({
      res,
      data: formatAuthPayload(req.user),
    });
  } catch {
    return sendError(res, 'Failed to fetch user profile', 500);
  }
};

export const switchRole = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const requestedRole = normalizeRole(req.body.role);
    const user = req.user!;

    if (!requestedRole) {
      return sendError(res, 'Invalid role specified.', 400);
    }

    const userRoles = normalizeRoles(user.roles as unknown as string[]);
    // Deny-by-default: users may ONLY switch into roles explicitly provisioned on their account
    if (!userRoles.includes(requestedRole)) {
      await AuditLog.create({
        userId: user._id,
        action: 'UNAUTHORIZED_ROLE_SWITCH_ATTEMPT',
        resource: 'User',
        resourceId: user._id.toString(),
        ipAddress: req.ip,
        details: { attemptedRole: requestedRole, authorizedRoles: userRoles },
      });
      return sendError(
        res,
        `Forbidden. Your account does not have authorized access to the ${requestedRole} role.`,
        403
      );
    }

    user.roles = userRoles;
    user.activeRole = requestedRole;
    await user.save();

    const token = signToken({
      userId: user._id.toString(),
      email: user.email,
      roles: user.roles,
      activeRole: user.activeRole,
      tokenVersion: user.tokenVersion ?? 0,
    });
    setAuthCookie(res, token);

    await AuditLog.create({
      userId: user._id,
      action: 'USER_SWITCH_ROLE',
      resource: 'User',
      resourceId: user._id.toString(),
      details: { activeRole: requestedRole },
    });

    return sendResponse({
      res,
      message: `Active role switched to ${requestedRole}`,
      data: { ...formatAuthPayload(user), token },
    });
  } catch {
    return sendError(res, 'Failed to switch role', 500);
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { name, phone, profileImage, bankDetails } = req.body;

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (profileImage !== undefined) user.profileImage = profileImage;
    if (bankDetails) {
      user.bankDetails = {
        ...user.bankDetails,
        ...bankDetails,
      };
    }

    await user.save();

    return sendResponse({
      res,
      message: 'Profile updated successfully',
      data: formatAuthPayload(user),
    });
  } catch {
    return sendError(res, 'Failed to update profile', 500);
  }
};

export const forgotPassword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return sendResponse({
        res,
        message: 'If an account with that email exists, a password reset link has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    await AuditLog.create({
      userId: user._id,
      action: 'PASSWORD_RESET_REQUEST',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return sendResponse({
      res,
      message: 'Password reset instructions generated successfully.',
      data: {
        ...(config.nodeEnv !== 'production' ? { demoResetToken: rawToken } : {}),
        expiresInMinutes: 30,
      },
    });
  } catch {
    return sendError(res, 'Failed to process password reset request', 500);
  }
};

export const resetPassword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return sendError(res, 'Password reset token is invalid or has expired.', 400);
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    await AuditLog.create({
      userId: user._id,
      action: 'PASSWORD_RESET_COMPLETE',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return sendResponse({
      res,
      message: 'Your password has been reset successfully. You can now log in.',
    });
  } catch {
    return sendError(res, 'Failed to reset password', 500);
  }
};
