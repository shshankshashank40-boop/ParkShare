import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { verifyToken, JwtPayload } from '../utils/jwt.js';
import { User, IUser } from '../models/User.js';
import { ParkingFacility } from '../models/ParkingFacility.js';
import { ParkingSpace } from '../models/ParkingSpace.js';
import { Booking } from '../models/Booking.js';
import { Vehicle } from '../models/Vehicle.js';
import { sendError } from '../utils/apiResponse.js';
import {
  computeEffectivePermissions,
  normalizeRole,
  normalizeRoles,
  Permission,
  ROLES,
  UserRole,
} from '../config/rbac.js';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  jwtPayload?: JwtPayload;
  effectivePermissions?: Permission[];
  facility?: any;
}

export const authenticateUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return sendError(res, 'Authentication required. Please log in.', 401);
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return sendError(res, 'User no longer exists or session is invalid.', 401);
    }

    if (user.accountStatus && user.accountStatus !== 'active') {
      return sendError(res, `Account is ${user.accountStatus}. Access denied.`, 403);
    }

    // Invalidate stale tokens if tokenVersion was bumped (suspension, role revocation, password reset)
    const currentVersion = user.tokenVersion ?? 0;
    const tokenVersion = decoded.tokenVersion ?? 0;
    if (tokenVersion !== currentVersion) {
      return sendError(res, 'Session expired or revoked. Please log in again.', 401);
    }

    // Normalize roles cleanly while preserving existing DB values
    const normalizedRoles = normalizeRoles(user.roles as unknown as string[]);
    const normalizedActiveRole = normalizeRole(user.activeRole as unknown as string) || normalizedRoles[0];
    const tokenActiveRole = normalizeRole(decoded.activeRole as unknown as string);

    if (!normalizedActiveRole || !normalizedRoles.includes(normalizedActiveRole)) {
      return sendError(res, 'Active role has been revoked or is unauthorized.', 403);
    }

    if (tokenActiveRole && !normalizedRoles.includes(tokenActiveRole)) {
      return sendError(res, 'Role authorization has been revoked. Please log in again.', 403);
    }

    // Keep normalized roles on the request user instance
    user.roles = normalizedRoles;
    user.activeRole = normalizedActiveRole;

    req.user = user;
    req.jwtPayload = decoded;
    req.effectivePermissions = computeEffectivePermissions(
      normalizedActiveRole,
      user.permissionOverrides
    );

    next();
  } catch (error) {
    return sendError(res, 'Invalid or expired session. Please log in again.', 401);
  }
};

// Backwards-compatible alias
export const authenticate = authenticateUser;

export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    let token = req.cookies?.token;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId);
      if (
        user &&
        (!user.accountStatus || user.accountStatus === 'active') &&
        (decoded.tokenVersion ?? 0) === (user.tokenVersion ?? 0)
      ) {
        const normalizedRoles = normalizeRoles(user.roles as unknown as string[]);
        const normalizedActive = normalizeRole(user.activeRole as unknown as string);
        if (normalizedActive && normalizedRoles.includes(normalizedActive)) {
          user.roles = normalizedRoles;
          user.activeRole = normalizedActive;
          req.user = user;
          req.jwtPayload = decoded;
          req.effectivePermissions = computeEffectivePermissions(
            normalizedActive,
            user.permissionOverrides
          );
        }
      }
    }
  } catch {
    // ignore token errors for optional auth
  }
  next();
};

export const authorizeRoles = (...allowedRoles: (UserRole | string)[]) => {
  const normalizedAllowed = normalizeRoles(allowedRoles as string[]);

  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, 'Unauthorized. Please log in.', 401);
    }

    const activeRole = normalizeRole(req.user.activeRole as unknown as string);
    if (!activeRole || !req.user.roles.includes(activeRole)) {
      return sendError(res, 'Forbidden. Active role is not authorized.', 403);
    }

    if (!normalizedAllowed.includes(activeRole)) {
      return sendError(
        res,
        `Forbidden. Active role '${activeRole}' cannot access this resource. Required: ${normalizedAllowed.join(', ')}`,
        403
      );
    }

    next();
  };
};

// Backwards-compatible alias
export const requireRole = authorizeRoles;

export const requirePermission = (...requiredPermissions: Permission[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, 'Unauthorized. Please log in.', 401);
    }

    const perms = req.effectivePermissions || [];
    const missing = requiredPermissions.filter((p) => !perms.includes(p));

    if (missing.length > 0) {
      return sendError(
        res,
        `Forbidden. Missing required permission(s): ${missing.join(', ')}`,
        403
      );
    }

    next();
  };
};

export const verifyResourceOwnership = (
  resourceType: 'facility' | 'space' | 'booking' | 'vehicle',
  paramKey = 'id'
) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', 401);
      if (req.user.activeRole === ROLES.ADMIN) return next();

      const resourceId = req.params[paramKey];
      if (!resourceId || !mongoose.Types.ObjectId.isValid(resourceId)) {
        return sendError(res, 'Resource not found', 404);
      }

      const userId = req.user._id.toString();

      if (resourceType === 'facility') {
        const fac = await ParkingFacility.findById(resourceId);
        if (!fac) return sendError(res, 'Parking facility not found', 404);
        if (fac.ownerId.toString() !== userId) {
          return sendError(res, 'Forbidden. You do not own this parking facility.', 403);
        }
        req.facility = fac;
      } else if (resourceType === 'space') {
        const space = await ParkingSpace.findById(resourceId);
        if (!space) return sendError(res, 'Parking space not found', 404);
        if (space.ownerId.toString() !== userId) {
          return sendError(res, 'Forbidden. You do not own this parking space.', 403);
        }
      } else if (resourceType === 'booking') {
        const booking = await Booking.findById(resourceId);
        if (!booking) return sendError(res, 'Booking not found', 404);
        const isParticipant =
          booking.driverId.toString() === userId || booking.ownerId.toString() === userId;
        if (!isParticipant) {
          return sendError(res, 'Forbidden. You do not have access to this booking.', 403);
        }
      } else if (resourceType === 'vehicle') {
        const vehicle = await Vehicle.findById(resourceId);
        if (!vehicle) return sendError(res, 'Vehicle not found', 404);
        if (vehicle.userId.toString() !== userId) {
          return sendError(res, 'Forbidden. You do not own this vehicle.', 403);
        }
      }

      next();
    } catch (err) {
      return sendError(res, 'Authorization verification failed', 500);
    }
  };
};

export const verifyOrganizationAccess = (paramKey = 'facilityId') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', 401);
      if (req.user.activeRole === ROLES.ADMIN) return next();

      const facilityId = req.params[paramKey];
      if (!facilityId || !mongoose.Types.ObjectId.isValid(facilityId)) {
        return sendError(res, 'Facility not found', 404);
      }

      const facility = await ParkingFacility.findById(facilityId);
      if (!facility) return sendError(res, 'Facility not found', 404);

      const userOrgId = req.user.organizationId?.toString();
      const facOrgId = facility.organizationId?.toString();
      const userId = req.user._id.toString();

      // Strict organization isolation: if either has an org, they must match;
      // otherwise fallback to direct corporateManagerId / ownerId assignment.
      if (userOrgId || facOrgId) {
        if (!userOrgId || !facOrgId || userOrgId !== facOrgId) {
          return sendError(
            res,
            'Forbidden. Facility does not belong to your organization.',
            403
          );
        }
      } else if (
        facility.corporateManagerId?.toString() !== userId &&
        facility.ownerId.toString() !== userId
      ) {
        return sendError(
          res,
          'Forbidden. You are not assigned as manager for this facility.',
          403
        );
      }

      req.facility = facility;
      next();
    } catch {
      return sendError(res, 'Failed to verify organization access', 500);
    }
  };
};

export const verifyFacilityAccess = (paramKey = 'facilityId') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', 401);
      if (req.user.activeRole === ROLES.ADMIN) return next();

      const facilityId = req.params[paramKey] || req.body?.facilityId;
      if (!facilityId) {
        return sendError(res, 'Facility identifier is required', 400);
      }
      if (!mongoose.Types.ObjectId.isValid(facilityId)) {
        return sendError(res, 'Facility not found', 404);
      }

      const facility = await ParkingFacility.findById(facilityId);
      if (!facility) return sendError(res, 'Facility not found', 404);

      const userId = req.user._id.toString();
      const activeRole = req.user.activeRole;

      if (activeRole === ROLES.SECURITY_GUARD) {
        const isAssignedOnFacility = facility.assignedGuards.some((g) => g.toString() === userId);
        const isAssignedOnUser = (req.user.assignedFacilities || []).some(
          (f) => f.toString() === facility._id.toString()
        );
        if (!isAssignedOnFacility && !isAssignedOnUser) {
          return sendError(
            res,
            'Forbidden. You are not assigned to this parking facility.',
            403
          );
        }
      } else if (activeRole === ROLES.CORPORATE_MANAGER) {
        const userOrgId = req.user.organizationId?.toString();
        const facOrgId = facility.organizationId?.toString();
        const isOrgMatch = Boolean(userOrgId && facOrgId && userOrgId === facOrgId);
        const isDirectMgr =
          !facOrgId &&
          (facility.corporateManagerId?.toString() === userId || facility.ownerId.toString() === userId);
        if (!isOrgMatch && !isDirectMgr) {
          return sendError(res, 'Forbidden. Facility belongs to another organization.', 403);
        }
      } else if (activeRole === ROLES.PARKING_OWNER) {
        if (facility.ownerId.toString() !== userId) {
          return sendError(res, 'Forbidden. You do not own this facility.', 403);
        }
      } else {
        return sendError(res, 'Forbidden. Insufficient facility access.', 403);
      }

      req.facility = facility;
      next();
    } catch {
      return sendError(res, 'Failed to verify facility access', 500);
    }
  };
};
