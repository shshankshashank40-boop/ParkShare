import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { ParkingFacility } from '../models/ParkingFacility.js';
import { ParkingSpace } from '../models/ParkingSpace.js';
import { Booking } from '../models/Booking.js';
import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { ROLES, normalizeRoles } from '../config/rbac.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

export const requestCorporateOnboarding = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { name, registrationNumber, contactEmail, contactPhone, address } = req.body;

    if (!name || !registrationNumber || !address) {
      return sendError(res, 'Organization name, registration number, and address are required.', 400);
    }

    const existingPending = await Organization.findOne({
      requestedBy: user._id,
      onboardingStatus: 'pending',
    });
    if (existingPending) {
      return sendError(res, 'You already have a pending corporate onboarding request.', 409);
    }

    const org = await Organization.create({
      name,
      registrationNumber,
      contactEmail: contactEmail || user.email,
      contactPhone: contactPhone || user.phone,
      address,
      onboardingStatus: 'pending',
      requestedBy: user._id,
      managers: [user._id],
    });

    await AuditLog.create({
      userId: user._id,
      action: 'CORPORATE_ONBOARDING_REQUESTED',
      resource: 'Organization',
      resourceId: org._id.toString(),
      details: { name, registrationNumber },
    });

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Corporate onboarding request submitted for administrator review.',
      data: { organization: org },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to submit corporate onboarding request', 500);
  }
};

export const getMyCorporateOnboardingStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const requests = await Organization.find({
      $or: [{ requestedBy: req.user!._id }, { managers: req.user!._id }],
    }).sort({ createdAt: -1 });

    return sendResponse({ res, data: { organizations: requests } });
  } catch {
    return sendError(res, 'Failed to fetch corporate onboarding status', 500);
  }
};

export const getCorporateFacilities = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const userId = user._id;

    // Strict organization isolation
    const query: any = user.organizationId
      ? { organizationId: user.organizationId }
      : {
          $or: [{ ownerId: userId }, { corporateManagerId: userId }],
          type: { $in: ['corporate', 'commercial'] },
        };

    const facilities = await ParkingFacility.find(query)
      .populate('assignedGuards', 'name email phone accountStatus')
      .populate('organizationId', 'name onboardingStatus');

    const facilitiesWithStats = await Promise.all(
      facilities.map(async (fac) => {
        const spaces = await ParkingSpace.find({ facilityId: fac._id });
        const totalSpaces = spaces.length;
        const employeeSpaces = spaces.filter((s) => s.corporateAllocation?.employeeOnly).length;
        const nighttimeSpaces = spaces.filter((s) => s.corporateAllocation?.nighttimePublicRelease).length;
        const liveParked = await Booking.countDocuments({
          facilityId: fac._id,
          status: 'checked_in',
        });

        return {
          ...fac.toObject(),
          spaces,
          stats: {
            totalSpaces,
            employeeSpaces,
            nighttimeSpaces,
            liveParked,
            available: Math.max(0, totalSpaces - liveParked),
          },
        };
      })
    );

    return sendResponse({ res, data: { facilities: facilitiesWithStats } });
  } catch {
    return sendError(res, 'Failed to fetch corporate facilities', 500);
  }
};

export const createBulkSpaces = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;
    const {
      zone,
      prefix = 'CP',
      startNumber,
      count = 10,
      pricing,
      supportedVehicles,
      isCovered,
      hasEVCharging,
      employeeOnly = false,
      nighttimePublicRelease = true,
    } = req.body;

    const facility = req.facility || (await ParkingFacility.findById(facilityId));
    if (!facility) return sendError(res, 'Facility not found', 404);

    const existingCount = await ParkingSpace.countDocuments({ facilityId: facility._id });
    const baseStart = typeof startNumber === 'number' && startNumber > 0 ? startNumber : existingCount + 1;

    const spaceDocs = [];
    for (let i = 0; i < count; i++) {
      const num = baseStart + i;
      spaceDocs.push({
        facilityId: facility._id,
        ownerId: facility.ownerId,
        spaceNumber: `${prefix}-${num}`,
        zone: zone || 'Basement 1',
        supportedVehicles: supportedVehicles || ['hatchback', 'sedan', 'suv', 'ev_car'],
        pricing: {
          hourlyRatePaise: pricing?.hourlyRatePaise || 4000,
          dailyRatePaise: pricing?.dailyRatePaise || 30000,
          monthlyRatePaise: pricing?.monthlyRatePaise || 450000,
        },
        bufferMinutes: 15,
        isCovered: isCovered ?? true,
        hasEVCharging: hasEVCharging ?? false,
        isActive: true,
        isCorporateAllocated: true,
        corporateAllocation: {
          employeeOnly,
          nighttimePublicRelease,
          nighttimeStart: '19:00',
          nighttimeEnd: '08:00',
        },
      });
    }

    const created = await ParkingSpace.insertMany(spaceDocs);
    const totalSpaces = await ParkingSpace.countDocuments({ facilityId: facility._id });
    await ParkingFacility.findByIdAndUpdate(facilityId, { $set: { totalSlots: totalSpaces } });

    return sendResponse({
      res,
      statusCode: 201,
      message: `Successfully created ${count} corporate parking slots in ${zone || 'Basement 1'}`,
      data: { createdCount: created.length, totalSpaces },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to create bulk slots', 500);
  }
};

export const updateSpaceAllocation = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId, spaceId } = req.params;
    const { zone, employeeOnly, nighttimePublicRelease, nighttimeStart, nighttimeEnd, isActive } = req.body;

    const space = await ParkingSpace.findOne({ _id: spaceId, facilityId });
    if (!space) return sendError(res, 'Parking space not found in this facility', 404);

    if (zone !== undefined) space.zone = zone;
    if (isActive !== undefined) space.isActive = isActive;
    space.corporateAllocation = {
      employeeOnly: employeeOnly ?? space.corporateAllocation?.employeeOnly ?? false,
      nighttimePublicRelease:
        nighttimePublicRelease ?? space.corporateAllocation?.nighttimePublicRelease ?? true,
      nighttimeStart: nighttimeStart || space.corporateAllocation?.nighttimeStart || '19:00',
      nighttimeEnd: nighttimeEnd || space.corporateAllocation?.nighttimeEnd || '08:00',
    };
    await space.save();

    return sendResponse({
      res,
      message: 'Space zone and allocation updated',
      data: { space },
    });
  } catch {
    return sendError(res, 'Failed to update space allocation', 500);
  }
};

export const configureNighttimeRelease = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;
    const { slotIds, enableNighttime, nighttimeStart = '19:00', nighttimeEnd = '08:00' } = req.body;

    const query: any = { facilityId };
    if (slotIds && slotIds.length > 0) {
      query._id = { $in: slotIds };
    }

    await ParkingSpace.updateMany(query, {
      $set: {
        'corporateAllocation.nighttimePublicRelease': enableNighttime,
        'corporateAllocation.nighttimeStart': nighttimeStart,
        'corporateAllocation.nighttimeEnd': nighttimeEnd,
      },
    });

    return sendResponse({
      res,
      message: `Nighttime public release ${enableNighttime ? 'enabled' : 'disabled'} for selected slots`,
    });
  } catch {
    return sendError(res, 'Failed to configure nighttime release', 500);
  }
};

export const assignSecurityGuard = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;
    const { guardEmail, guardName, guardPhone, guardPassword } = req.body;

    if (!guardEmail) {
      return sendError(res, 'Guard email is required.', 400);
    }

    const facility = req.facility || (await ParkingFacility.findById(facilityId));
    if (!facility) return sendError(res, 'Facility not found', 404);

    let guard = await User.findOne({ email: guardEmail.toLowerCase().trim() });
    let createdNewGuard = false;

    if (!guard) {
      if (!guardName || !guardPassword || guardPassword.length < 6) {
        return sendError(
          res,
          'User not found. Provide Guard Name and Password (min 6 chars) to invite & create a new Security Guard account.',
          404
        );
      }
      guard = await User.create({
        name: guardName.trim(),
        email: guardEmail.toLowerCase().trim(),
        phone: (guardPhone || '9000000000').trim(),
        password: guardPassword,
        roles: [ROLES.SECURITY_GUARD],
        activeRole: ROLES.SECURITY_GUARD,
        accountStatus: 'active',
        verificationStatus: 'verified',
        organizationId: facility.organizationId || undefined,
        assignedFacilities: [facility._id],
      });
      createdNewGuard = true;
    } else {
      const currentRoles = normalizeRoles(guard.roles as unknown as string[]);
      if (!currentRoles.includes(ROLES.SECURITY_GUARD)) {
        currentRoles.push(ROLES.SECURITY_GUARD);
      }
      guard.roles = currentRoles;
      if (guard.roles.length === 1) {
        guard.activeRole = ROLES.SECURITY_GUARD;
      }

      const assignedFacs = (guard.assignedFacilities || []).map((id) => id.toString());
      if (!assignedFacs.includes(facility._id.toString())) {
        guard.assignedFacilities.push(facility._id);
      }
      if (facility.organizationId && !guard.organizationId) {
        guard.organizationId = facility.organizationId;
      }
      await guard.save();
    }

    if (!facility.assignedGuards.some((g: any) => g.toString() === guard!._id.toString())) {
      facility.assignedGuards.push(guard._id);
      await facility.save();
    }

    await Notification.create({
      userId: guard._id,
      title: 'Facility Security Assignment',
      message: `You have been authorized as a Security Guard for ${facility.name}.`,
      type: 'system',
      metadata: { facilityId: facility._id.toString() },
    });

    return sendResponse({
      res,
      statusCode: createdNewGuard ? 201 : 200,
      message: createdNewGuard
        ? `Created Security Guard account (${guard.email}) and assigned to ${facility.name}.`
        : `Guard ${guard.name} assigned to ${facility.name}.`,
      data: { guard: { _id: guard._id, name: guard.name, email: guard.email, phone: guard.phone } },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to assign security guard', 500);
  }
};

export const removeSecurityGuard = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId, guardId } = req.params;
    const facility = req.facility || (await ParkingFacility.findById(facilityId));
    if (!facility) return sendError(res, 'Facility not found', 404);

    facility.assignedGuards = facility.assignedGuards.filter(
      (g: any) => g.toString() !== guardId
    );
    await facility.save();

    await User.findByIdAndUpdate(guardId, {
      $pull: { assignedFacilities: facility._id },
      $inc: { tokenVersion: 1 },
    });

    return sendResponse({
      res,
      message: 'Security guard unassigned from facility',
    });
  } catch {
    return sendError(res, 'Failed to unassign security guard', 500);
  }
};

export const getCorporateAnalytics = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;

    const [totalBookings, completedBookings, liveCheckedIn, facilityReservations, revenueAgg] =
      await Promise.all([
        Booking.countDocuments({ facilityId }),
        Booking.countDocuments({ facilityId, status: 'completed' }),
        Booking.countDocuments({ facilityId, status: 'checked_in' }),
        Booking.find({ facilityId })
          .populate('parkingSpaceId', 'spaceNumber zone')
          .populate('driverId', 'name email phone')
          .sort({ createdAt: -1 })
          .limit(20),
        Booking.aggregate([
          { $match: { facilityId: new mongoose.Types.ObjectId(facilityId), paymentStatus: 'paid' } },
          {
            $group: {
              _id: null,
              totalGrossPaise: { $sum: '$pricing.totalAmountPaise' },
              totalOwnerPaise: { $sum: '$pricing.ownerEarningsPaise' },
              totalHours: { $sum: '$totalHours' },
            },
          },
        ]),
      ]);

    const revenue = revenueAgg[0] || { totalGrossPaise: 0, totalOwnerPaise: 0, totalHours: 0 };

    return sendResponse({
      res,
      data: {
        totalBookings,
        completedBookings,
        liveCheckedIn,
        facilityReservations,
        revenueRupees: {
          gross: (revenue.totalGrossPaise || 0) / 100,
          corporateEarnings: (revenue.totalOwnerPaise || 0) / 100,
        },
        totalParkedHours: revenue.totalHours || 0,
      },
    });
  } catch {
    return sendError(res, 'Failed to fetch corporate analytics', 500);
  }
};

export const exportBookingsCsv = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;

    const bookings = await Booking.find({ facilityId })
      .populate('parkingSpaceId', 'spaceNumber zone')
      .populate('driverId', 'name email phone')
      .sort({ createdAt: -1 });

    const headers = [
      'Booking Code',
      'Driver Name',
      'Driver Phone',
      'Vehicle Number',
      'Slot',
      'Zone',
      'Start Time (UTC)',
      'End Time (UTC)',
      'Hours',
      'Amount (INR)',
      'Status',
      'Payment Status',
    ];

    const rows = bookings.map((b) => [
      b.bookingCode,
      (b.driverId as any)?.name || 'N/A',
      (b.driverId as any)?.phone || 'N/A',
      b.vehicleSnapshot?.registrationNumber || 'N/A',
      (b.parkingSpaceId as any)?.spaceNumber || 'N/A',
      (b.parkingSpaceId as any)?.zone || 'N/A',
      b.startTime.toISOString(),
      b.endTime.toISOString(),
      b.totalHours,
      (b.pricing.totalAmountPaise / 100).toFixed(2),
      b.status,
      b.paymentStatus,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="facility-${facilityId}-report.csv"`);
    return res.status(200).send(csvContent);
  } catch {
    return sendError(res, 'Failed to export CSV report', 500);
  }
};
