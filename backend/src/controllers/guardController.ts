import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Booking } from '../models/Booking.js';
import { AccessLog } from '../models/AccessLog.js';
import { ParkingFacility } from '../models/ParkingFacility.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { validatePass } from '../services/qrService.js';
import { ROLES } from '../config/rbac.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

function isGuardAssignedToFacility(user: any, facility: any): boolean {
  if (user.activeRole === ROLES.ADMIN) return true;
  const userId = user._id.toString();
  const facId = (facility._id || facility).toString();
  const onFacility = (facility.assignedGuards || []).some((g: any) => g.toString() === userId);
  const onUser = (user.assignedFacilities || []).some((f: any) => f.toString() === facId);
  return onFacility || onUser;
}

function sanitizeBookingForGuard(booking: any) {
  const b = typeof booking.toObject === 'function' ? booking.toObject() : booking;
  return {
    _id: b._id,
    bookingCode: b.bookingCode,
    status: b.status,
    facilityId: b.facilityId?._id
      ? { _id: b.facilityId._id, name: b.facilityId.name, address: b.facilityId.address }
      : b.facilityId,
    parkingSpaceId: b.parkingSpaceId,
    vehicleSnapshot: b.vehicleSnapshot,
    driverId: b.driverId?._id
      ? { _id: b.driverId._id, name: b.driverId.name }
      : b.driverId,
    startTime: b.startTime,
    endTime: b.endTime,
    checkInTime: b.checkInTime,
    checkOutTime: b.checkOutTime,
    overstayStatus: b.overstayStatus,
  };
}

export const getAssignedFacilities = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const query =
      user.activeRole === ROLES.ADMIN
        ? {}
        : {
            $or: [
              { assignedGuards: user._id },
              { _id: { $in: user.assignedFacilities || [] } },
            ],
          };

    const facilities = await ParkingFacility.find(query)
      .select('name type address totalSlots operatingHours instructions amenities isActive')
      .sort({ name: 1 });

    return sendResponse({ res, data: { facilities } });
  } catch {
    return sendError(res, 'Failed to fetch assigned facilities', 500);
  }
};

export const scanOrVerifyPass = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { tokenOrCode, facilityId } = req.body;
    const guardId = req.user!._id.toString();

    if (!tokenOrCode) {
      return sendError(res, 'Token or booking code is required', 400);
    }

    const validation = await validatePass({
      tokenOrCode,
      facilityId,
      guardId,
    });

    if (validation.booking) {
      const bookingFacId = (validation.booking.facilityId as any)?._id || validation.booking.facilityId;
      const facility = await ParkingFacility.findById(bookingFacId);
      if (facility && !isGuardAssignedToFacility(req.user!, facility)) {
        return sendError(
          res,
          'Forbidden. You are not assigned to verify passes for this facility.',
          403
        );
      }
      validation.booking = sanitizeBookingForGuard(validation.booking) as any;
    }

    return sendResponse({
      res,
      data: { validation },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Pass validation failed', 500);
  }
};

export const checkInVehicle = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bookingId, notes } = req.body;
    const guardId = req.user!._id;

    const booking = await Booking.findById(bookingId).populate('facilityId');
    if (!booking) return sendError(res, 'Booking not found', 404);

    const facility = booking.facilityId as any;
    if (!isGuardAssignedToFacility(req.user!, facility)) {
      return sendError(res, 'Forbidden. You are not assigned to this parking facility.', 403);
    }

    if (booking.status !== 'confirmed') {
      return sendError(res, `Cannot check-in booking with status '${booking.status}'`, 400);
    }

    booking.status = 'checked_in';
    booking.checkInTime = new Date();
    booking.qrAccessPass.isValidated = true;
    await booking.save();

    await AccessLog.create({
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      guardId,
      facilityId: facility._id,
      action: 'check_in_scan',
      result: 'success',
      vehicleNumber: booking.vehicleSnapshot.registrationNumber,
      notes: notes || 'Verified at gate',
    });

    await Notification.create({
      userId: booking.driverId,
      title: 'Vehicle Checked In',
      message: `Your vehicle (${booking.vehicleSnapshot.registrationNumber}) has been verified and parked at ${facility.name}.`,
      type: 'checked_in',
      metadata: { bookingId: booking._id.toString() },
    });

    return sendResponse({
      res,
      message: 'Vehicle successfully checked in!',
      data: { booking: sanitizeBookingForGuard(booking) },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Check-in failed', 500);
  }
};

export const checkOutVehicle = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bookingId, notes } = req.body;
    const guardId = req.user!._id;

    const booking = await Booking.findById(bookingId).populate('facilityId');
    if (!booking) return sendError(res, 'Booking not found', 404);

    const facility = booking.facilityId as any;
    if (!isGuardAssignedToFacility(req.user!, facility)) {
      return sendError(res, 'Forbidden. You are not assigned to this parking facility.', 403);
    }

    if (booking.status !== 'checked_in') {
      return sendError(res, `Cannot check-out booking with status '${booking.status}'`, 400);
    }

    const now = new Date();
    const isOverstay = now > new Date(booking.endTime);
    const overstayMinutes = isOverstay ? Math.floor((now.getTime() - booking.endTime.getTime()) / 60000) : 0;

    booking.status = 'completed';
    booking.checkOutTime = now;
    await booking.save();

    await AccessLog.create({
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      guardId,
      facilityId: facility._id,
      action: 'check_out_scan',
      result: isOverstay ? 'overstay_detected' : 'success',
      vehicleNumber: booking.vehicleSnapshot.registrationNumber,
      notes: isOverstay ? `Overstayed by ${overstayMinutes} minutes. ${notes || ''}` : notes || 'Exited gate normally',
    });

    await Notification.create({
      userId: booking.driverId,
      title: 'Parking Completed',
      message: `Thank you for parking at ${facility.name}. Your exit has been recorded.`,
      type: 'system',
      metadata: { bookingId: booking._id.toString() },
    });

    return sendResponse({
      res,
      message: isOverstay
        ? `Vehicle checked out. Recorded overstay of ${overstayMinutes} minutes.`
        : 'Vehicle checked out successfully!',
      data: {
        booking: sanitizeBookingForGuard(booking),
        overstayMinutes,
        isOverstay,
      },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Check-out failed', 500);
  }
};

export const getFacilityOccupancy = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;

    const facility = req.facility || (await ParkingFacility.findById(facilityId));
    if (!facility) return sendError(res, 'Facility not found', 404);

    const checkedInBookings = await Booking.find({
      facilityId,
      status: 'checked_in',
    })
      .populate('parkingSpaceId', 'spaceNumber zone')
      .populate('driverId', 'name')
      .sort({ checkInTime: -1 });

    const upcomingBookings = await Booking.find({
      facilityId,
      status: 'confirmed',
      startTime: {
        $gte: new Date(Date.now() - 2 * 60 * 60 * 1000),
        $lte: new Date(Date.now() + 12 * 60 * 60 * 1000),
      },
    })
      .populate('parkingSpaceId', 'spaceNumber zone')
      .populate('driverId', 'name')
      .sort({ startTime: 1 });

    const nowMs = Date.now();
    const graceWindowMs = 15 * 60 * 1000;
    const departureWindowMs = 60 * 60 * 1000;

    const enrichedCheckedIn = checkedInBookings.map((b) => {
      const endMs = new Date(b.endTime).getTime();
      const diffMs = nowMs - endMs;
      const isOverstay = diffMs > graceWindowMs;
      const isGracePeriod = diffMs > 0 && diffMs <= graceWindowMs;
      const overstayMinutes = diffMs > 0 ? Math.floor(diffMs / 60000) : 0;

      const sanitized = sanitizeBookingForGuard(b);
      sanitized.overstayStatus = {
        isOverstay,
        isGracePeriod,
        overstayMinutes,
      };
      return sanitized;
    });

    const upcomingDepartures = enrichedCheckedIn.filter((b) => {
      const msLeft = new Date(b.endTime).getTime() - nowMs;
      return msLeft <= departureWindowMs;
    });

    const totalSlots = facility.totalSlots || 10;
    const parkedCount = enrichedCheckedIn.length;
    const overstayCount = enrichedCheckedIn.filter((b) => b.overstayStatus.isOverstay).length;
    const graceCount = enrichedCheckedIn.filter((b) => b.overstayStatus.isGracePeriod).length;
    const availableCount = Math.max(0, totalSlots - parkedCount);
    const occupancyRate = Math.round((parkedCount / totalSlots) * 100);

    return sendResponse({
      res,
      data: {
        facility: {
          id: facility._id,
          name: facility.name,
          address: facility.address,
          totalSlots,
          operatingHours: facility.operatingHours,
          instructions: facility.instructions,
        },
        occupancy: {
          totalSlots,
          parkedCount,
          availableCount,
          occupancyRate,
          overstayCount,
          graceCount,
          upcomingDeparturesCount: upcomingDepartures.length,
        },
        checkedInBookings: enrichedCheckedIn,
        upcomingBookings: upcomingBookings.map(sanitizeBookingForGuard),
        upcomingDepartures,
      },
    });
  } catch {
    return sendError(res, 'Failed to fetch facility occupancy', 500);
  }
};

export const getAccessLogs = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;
    const logs = await AccessLog.find({ facilityId })
      .populate('guardId', 'name')
      .sort({ createdAt: -1 })
      .limit(50);

    return sendResponse({ res, data: { logs } });
  } catch {
    return sendError(res, 'Failed to fetch access logs', 500);
  }
};

export const reportIncident = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId, vehicleNumber = 'N/A', description } = req.body;
    if (!description || description.trim().length < 5) {
      return sendError(res, 'Please provide incident details (at least 5 characters).', 400);
    }

    const facility = req.facility || (await ParkingFacility.findById(facilityId));
    if (!facility) return sendError(res, 'Facility not found', 404);

    const log = await AccessLog.create({
      guardId: req.user!._id,
      facilityId: facility._id,
      action: 'incident_report',
      result: 'incident_logged',
      vehicleNumber: vehicleNumber.toUpperCase(),
      notes: description.trim(),
    });

    const admins = await User.find({ roles: ROLES.ADMIN }).select('_id');
    const recipientIds = new Set<string>(admins.map((a) => a._id.toString()));
    if (facility.corporateManagerId) recipientIds.add(facility.corporateManagerId.toString());
    if (facility.ownerId) recipientIds.add(facility.ownerId.toString());

    await Notification.insertMany(
      Array.from(recipientIds).map((uid) => ({
        userId: uid,
        title: `Security Incident at ${facility.name}`,
        message: `${vehicleNumber !== 'N/A' ? `[${vehicleNumber}] ` : ''}${description.trim()}`,
        type: 'system',
        metadata: { facilityId: facility._id.toString() },
      }))
    );

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Incident logged and security managers notified.',
      data: { log },
    });
  } catch {
    return sendError(res, 'Failed to log security incident', 500);
  }
};
