import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { ParkingFacility } from '../models/ParkingFacility.js';
import { ParkingSpace } from '../models/ParkingSpace.js';
import { Booking } from '../models/Booking.js';
import { Dispute } from '../models/Dispute.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { Payment } from '../models/Payment.js';
import { Organization } from '../models/Organization.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { normalizeRoles, normalizeRole, ROLES } from '../config/rbac.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

export const getAdminOverview = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalFacilities = await ParkingFacility.countDocuments();
    const activeFacilities = await ParkingFacility.countDocuments({ verificationStatus: 'approved', isActive: true });
    const pendingApprovals = await ParkingFacility.countDocuments({ verificationStatus: 'pending' });
    const totalSpaces = await ParkingSpace.countDocuments();

    const totalBookings = await Booking.countDocuments();
    const completedBookings = await Booking.countDocuments({ status: 'completed' });
    const activeReservations = await Booking.countDocuments({ status: { $in: ['confirmed', 'checked_in'] } });
    const openDisputes = await Dispute.countDocuments({ status: 'open' });

    // Revenue aggregations from paid bookings
    const revenueAgg = await Booking.aggregate([
      { $match: { paymentStatus: 'paid' } },
      {
        $group: {
          _id: null,
          grossBookingValuePaise: { $sum: '$pricing.totalAmountPaise' },
          platformCommissionPaise: { $sum: '$pricing.platformCommissionPaise' },
          ownerEarningsPaise: { $sum: '$pricing.ownerEarningsPaise' },
        },
      },
    ]);

    const revenue = revenueAgg[0] || {
      grossBookingValuePaise: 0,
      platformCommissionPaise: 0,
      ownerEarningsPaise: 0,
    };

    // Monthly bookings trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    const monthlyTrends = await Booking.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
          grossValue: { $sum: '$pricing.totalAmountPaise' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Popular areas
    const popularAreas = await ParkingFacility.aggregate([
      {
        $group: {
          _id: '$address.area',
          facilityCount: { $sum: 1 },
          totalSlots: { $sum: '$totalSlots' },
        },
      },
      { $sort: { facilityCount: -1 } },
      { $limit: 6 },
    ]);

    return sendResponse({
      res,
      data: {
        metrics: {
          totalUsers,
          totalFacilities,
          activeFacilities,
          pendingApprovals,
          totalSpaces,
          totalBookings,
          completedBookings,
          activeReservations,
          openDisputes,
          grossBookingValueRupees: Math.round(revenue.grossBookingValuePaise / 100),
          platformCommissionRupees: Math.round(revenue.platformCommissionPaise / 100),
          ownerEarningsRupees: Math.round(revenue.ownerEarningsPaise / 100),
        },
        monthlyTrends: monthlyTrends.map((t) => ({
          month: `${t._id.month}/${t._id.year}`,
          bookings: t.count,
          revenueRupees: Math.round(t.grossValue / 100),
        })),
        popularAreas: popularAreas.map((a) => ({
          area: a._id || 'Bengaluru',
          facilityCount: a.facilityCount,
          totalSlots: a.totalSlots,
        })),
      },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch admin overview', 500);
  }
};

export const getListingsForAdmin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.query;
    const query: any = {};
    if (status) query.verificationStatus = status;

    const facilities = await ParkingFacility.find(query)
      .populate('ownerId', 'name email phone')
      .sort({ createdAt: -1 });

    return sendResponse({ res, data: { facilities } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch facilities for admin', 500);
  }
};

export const updateListingVerification = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const facility = await ParkingFacility.findById(id);
    if (!facility) return sendError(res, 'Facility not found', 404);

    facility.verificationStatus = status;
    await facility.save();

    // Notify owner
    await Notification.create({
      userId: facility.ownerId,
      title: `Listing ${status === 'approved' ? 'Approved! 🎉' : 'Status Updated'}`,
      message: `Your listing for "${facility.name}" has been marked as ${status}.${adminNotes ? ` Note: ${adminNotes}` : ''}`,
      type: 'listing_approved',
      metadata: { facilityId: facility._id.toString() },
    });

    await AuditLog.create({
      userId: req.user!._id,
      action: 'ADMIN_LISTING_VERIFICATION_UPDATE',
      resource: 'ParkingFacility',
      resourceId: facility._id.toString(),
      details: { newStatus: status, adminNotes },
    });

    return sendResponse({
      res,
      message: `Facility listing status changed to ${status}`,
      data: { facility },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to update listing verification', 500);
  }
};

export const getAllUsers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { role } = req.query;
    const query: any = {};
    if (role) query.roles = role;

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    return sendResponse({ res, data: { users } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch users', 500);
  }
};

export const getDisputes = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const disputes = await Dispute.find()
      .populate('bookingId')
      .populate('raisedBy', 'name email phone')
      .populate('againstUser', 'name email phone')
      .sort({ createdAt: -1 });

    return sendResponse({ res, data: { disputes } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch disputes', 500);
  }
};

export const resolveDispute = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status = 'resolved', resolution, refundGrantedPaise = 0 } = req.body;

    const dispute = await Dispute.findById(id);
    if (!dispute) return sendError(res, 'Dispute not found', 404);

    dispute.status = status;
    dispute.resolution = resolution;
    dispute.resolvedBy = req.user!._id;
    dispute.refundGrantedPaise = refundGrantedPaise;
    await dispute.save();

    // If refund granted, mark booking refund
    if (refundGrantedPaise > 0) {
      await Booking.findByIdAndUpdate(dispute.bookingId, {
        $inc: { refundAmountPaise: refundGrantedPaise },
        paymentStatus: 'refunded',
      });
    }

    // Notify user
    await Notification.create({
      userId: dispute.raisedBy,
      title: 'Dispute Resolved',
      message: `Your dispute for booking has been resolved: ${resolution}`,
      type: 'system',
      metadata: { bookingId: dispute.bookingId.toString() },
    });

    return sendResponse({
      res,
      message: 'Dispute resolved successfully',
      data: { dispute },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to resolve dispute', 500);
  }
};

export const getSystemAuditLogs = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = await AuditLog.find()
      .populate('userId', 'name email')
      .sort({ timestamp: -1 })
      .limit(100);

    return sendResponse({ res, data: { logs } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch audit logs', 500);
  }
};

export const updateUserAccess = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { roles, activeRole, accountStatus, organizationId, assignedFacilities, permissionOverrides } = req.body;

    const target = await User.findById(id);
    if (!target) return sendError(res, 'User not found', 404);

    let shouldRevokeSessions = false;

    if (roles !== undefined) {
      const normalized = normalizeRoles(roles);
      if (normalized.length === 0) {
        return sendError(res, 'User must have at least one valid role.', 400);
      }
      const previousRoles = normalizeRoles(target.roles as unknown as string[]);
      const removedRole = previousRoles.some((r) => !normalized.includes(r));
      if (removedRole) shouldRevokeSessions = true;

      target.roles = normalized;
      if (!normalized.includes(target.activeRole)) {
        target.activeRole = normalized[0];
        shouldRevokeSessions = true;
      }
    }

    if (activeRole !== undefined) {
      const normActive = normalizeRole(activeRole);
      if (!normActive || !target.roles.includes(normActive)) {
        return sendError(res, 'Active role must be one of the user authorized roles.', 400);
      }
      target.activeRole = normActive;
    }

    if (accountStatus !== undefined) {
      if (!['active', 'suspended', 'deactivated'].includes(accountStatus)) {
        return sendError(res, 'Invalid account status.', 400);
      }
      if (accountStatus !== 'active') shouldRevokeSessions = true;
      target.accountStatus = accountStatus;
    }

    if (organizationId !== undefined) {
      target.organizationId = organizationId || undefined;
    }

    if (Array.isArray(assignedFacilities)) {
      target.assignedFacilities = assignedFacilities;
      for (const facId of assignedFacilities) {
        await ParkingFacility.findByIdAndUpdate(facId, {
          $addToSet: { assignedGuards: target._id },
        });
      }
    }

    if (permissionOverrides) {
      target.permissionOverrides = {
        grant: Array.isArray(permissionOverrides.grant) ? permissionOverrides.grant : target.permissionOverrides?.grant || [],
        revoke: Array.isArray(permissionOverrides.revoke) ? permissionOverrides.revoke : target.permissionOverrides?.revoke || [],
      };
    }

    if (shouldRevokeSessions) {
      target.tokenVersion = (target.tokenVersion ?? 0) + 1;
    }

    await target.save();

    await AuditLog.create({
      userId: req.user!._id,
      action: 'ADMIN_USER_ACCESS_UPDATE',
      resource: 'User',
      resourceId: target._id.toString(),
      details: {
        roles: target.roles,
        activeRole: target.activeRole,
        accountStatus: target.accountStatus,
        sessionRevoked: shouldRevokeSessions,
      },
    });

    const sanitized = target.toObject();
    delete sanitized.password;

    return sendResponse({
      res,
      message: 'User access and roles updated successfully',
      data: { user: sanitized },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to update user access', 500);
  }
};

export const getCorporateRequests = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const requests = await Organization.find()
      .populate('requestedBy', 'name email phone')
      .sort({ createdAt: -1 });
    return sendResponse({ res, data: { requests } });
  } catch {
    return sendError(res, 'Failed to fetch corporate onboarding requests', 500);
  }
};

export const reviewCorporateRequest = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return sendError(res, 'Status must be approved or rejected', 400);
    }

    const org = await Organization.findById(id);
    if (!org) return sendError(res, 'Organization request not found', 404);

    org.onboardingStatus = status;
    org.adminNotes = adminNotes || '';
    org.reviewedBy = req.user!._id;
    org.reviewedAt = new Date();
    await org.save();

    if (status === 'approved') {
      const requester = await User.findById(org.requestedBy);
      if (requester) {
        const roles = normalizeRoles(requester.roles as unknown as string[]);
        if (!roles.includes(ROLES.CORPORATE_MANAGER)) {
          roles.push(ROLES.CORPORATE_MANAGER);
        }
        requester.roles = roles;
        requester.organizationId = org._id;
        requester.organizationName = org.name;
        await requester.save();

        await Notification.create({
          userId: requester._id,
          title: 'Corporate Onboarding Approved',
          message: `Your organization "${org.name}" has been approved. You can now switch to Corporate Manager mode.`,
          type: 'system',
        });
      }
    }

    await AuditLog.create({
      userId: req.user!._id,
      action: 'ADMIN_CORPORATE_ONBOARDING_REVIEW',
      resource: 'Organization',
      resourceId: org._id.toString(),
      details: { status, adminNotes },
    });

    return sendResponse({
      res,
      message: `Corporate onboarding request ${status}`,
      data: { organization: org },
    });
  } catch {
    return sendError(res, 'Failed to review corporate request', 500);
  }
};

export const getAllBookings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const bookings = await Booking.find()
      .populate('driverId', 'name email phone')
      .populate('ownerId', 'name email')
      .populate('facilityId', 'name address')
      .populate('parkingSpaceId', 'spaceNumber zone')
      .sort({ createdAt: -1 })
      .limit(100);
    return sendResponse({ res, data: { bookings } });
  } catch {
    return sendError(res, 'Failed to fetch platform bookings', 500);
  }
};

export const getAllPayments = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const payments = await Payment.find()
      .populate('userId', 'name email')
      .populate('bookingId', 'bookingCode status pricing')
      .sort({ createdAt: -1 })
      .limit(100);
    return sendResponse({ res, data: { payments } });
  } catch {
    return sendError(res, 'Failed to fetch platform payments', 500);
  }
};

export const issuePaymentRefund = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bookingId } = req.params;
    const { reason = 'Refunded by Platform Administrator' } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) return sendError(res, 'Booking not found', 404);

    if (booking.paymentStatus !== 'paid') {
      return sendError(res, `Booking payment status is '${booking.paymentStatus}', cannot refund.`, 400);
    }

    booking.paymentStatus = 'refunded';
    booking.refundAmountPaise = booking.pricing.totalAmountPaise;
    booking.status = 'cancelled';
    booking.cancellationReason = reason;
    booking.cancelledAt = new Date();
    await booking.save();

    await Payment.updateMany({ bookingId: booking._id }, { $set: { status: 'refunded' } });

    await Notification.create({
      userId: booking.driverId,
      title: 'Refund Issued',
      message: `A refund of ₹${Math.round(booking.refundAmountPaise / 100)} has been processed for booking ${booking.bookingCode}.`,
      type: 'system',
    });

    await AuditLog.create({
      userId: req.user!._id,
      action: 'ADMIN_PAYMENT_REFUND',
      resource: 'Booking',
      resourceId: booking._id.toString(),
      details: { bookingCode: booking.bookingCode, refundPaise: booking.refundAmountPaise, reason },
    });

    return sendResponse({
      res,
      message: 'Refund processed successfully',
      data: { booking },
    });
  } catch {
    return sendError(res, 'Failed to process refund', 500);
  }
};

export const getPlatformSettings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    let settings = await PlatformSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = await PlatformSettings.create({ key: 'global' });
    }
    return sendResponse({ res, data: { settings } });
  } catch {
    return sendError(res, 'Failed to load platform settings', 500);
  }
};

export const updatePlatformSettings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { commissionPercent, defaultBufferMinutes, overstayGraceMinutes, maintenanceMode } = req.body;
    let settings = await PlatformSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = new PlatformSettings({ key: 'global' });
    }

    if (commissionPercent !== undefined) settings.commissionPercent = Number(commissionPercent);
    if (defaultBufferMinutes !== undefined) settings.defaultBufferMinutes = Number(defaultBufferMinutes);
    if (overstayGraceMinutes !== undefined) settings.overstayGraceMinutes = Number(overstayGraceMinutes);
    if (maintenanceMode !== undefined) settings.maintenanceMode = Boolean(maintenanceMode);
    settings.updatedBy = req.user!._id;
    await settings.save();

    await AuditLog.create({
      userId: req.user!._id,
      action: 'ADMIN_SETTINGS_UPDATE',
      resource: 'PlatformSettings',
      resourceId: settings._id.toString(),
      details: { commissionPercent: settings.commissionPercent, maintenanceMode: settings.maintenanceMode },
    });

    return sendResponse({
      res,
      message: 'Platform settings updated',
      data: { settings },
    });
  } catch {
    return sendError(res, 'Failed to update platform settings', 500);
  }
};
