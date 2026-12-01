import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { ParkingSpace } from '../models/ParkingSpace.js';
import { ParkingFacility } from '../models/ParkingFacility.js';
import { Vehicle } from '../models/Vehicle.js';
import { User } from '../models/User.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

export const getDriverDashboard = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const driverId = req.user!._id;
    const now = new Date();

    const [
      upcomingBookings,
      activeSessions,
      recentHistory,
      payments,
      vehiclesCount,
      userDoc,
      nearbyFacilities,
    ] = await Promise.all([
      Booking.find({
        driverId,
        status: 'confirmed',
        endTime: { $gte: now },
      })
        .populate('facilityId', 'name address location amenities')
        .populate('parkingSpaceId', 'spaceNumber zone isCovered hasEVCharging')
        .sort({ startTime: 1 })
        .limit(10),
      Booking.find({
        driverId,
        status: 'checked_in',
      })
        .populate('facilityId', 'name address location')
        .populate('parkingSpaceId', 'spaceNumber zone')
        .sort({ checkInTime: -1 }),
      Booking.find({ driverId })
        .populate('facilityId', 'name address')
        .populate('parkingSpaceId', 'spaceNumber zone')
        .sort({ createdAt: -1 })
        .limit(20),
      Payment.find({ userId: driverId })
        .populate('bookingId', 'bookingCode startTime endTime status')
        .sort({ createdAt: -1 })
        .limit(20),
      Vehicle.countDocuments({ userId: driverId }),
      User.findById(driverId).populate({
        path: 'favoriteSpaces',
        populate: { path: 'facilityId', select: 'name address amenities verificationStatus' },
      }),
      ParkingFacility.find({ verificationStatus: 'approved', isActive: true })
        .select('name type address totalSlots amenities location')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    const expenditureAgg = await Booking.aggregate([
      {
        $match: {
          driverId: new mongoose.Types.ObjectId(driverId.toString()),
          paymentStatus: 'paid',
        },
      },
      {
        $group: {
          _id: null,
          totalPaise: { $sum: '$pricing.totalAmountPaise' },
          totalHours: { $sum: '$totalHours' },
          paidBookingsCount: { $sum: 1 },
        },
      },
    ]);

    const summary = expenditureAgg[0] || {
      totalPaise: 0,
      totalHours: 0,
      paidBookingsCount: 0,
    };

    // Attach primary space pricing to nearbyFacilities for quick booking CTA
    const nearbyFacilityIds = nearbyFacilities.map((f) => f._id);
    const nearbySpaces = await ParkingSpace.find({
      facilityId: { $in: nearbyFacilityIds },
      isActive: true,
    });

    const nearbyWithPrimarySpace = nearbyFacilities.map((fac) => {
      const space = nearbySpaces.find((s) => s.facilityId.toString() === fac._id.toString());
      return {
        facility: fac,
        primarySpace: space || null,
      };
    });

    return sendResponse({
      res,
      data: {
        metrics: {
          upcomingCount: upcomingBookings.length,
          activeSessionsCount: activeSessions.length,
          totalExpenditureRupees: Math.round((summary.totalPaise || 0) / 100),
          totalParkedHours: summary.totalHours || 0,
          paidBookingsCount: summary.paidBookingsCount || 0,
          vehiclesCount,
          favoritesCount: (userDoc?.favoriteSpaces || []).length,
        },
        upcomingBookings,
        activeSessions,
        recentBookings: recentHistory,
        payments,
        favoriteSpaces: userDoc?.favoriteSpaces || [],
        nearbyParking: nearbyWithPrimarySpace.filter((x) => x.primarySpace !== null),
      },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to load driver dashboard', 500);
  }
};

export const addFavoriteSpace = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spaceId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(spaceId)) {
      return sendError(res, 'Invalid parking space ID', 400);
    }

    const space = await ParkingSpace.findById(spaceId);
    if (!space) return sendError(res, 'Parking space not found', 404);

    await User.findByIdAndUpdate(req.user!._id, {
      $addToSet: { favoriteSpaces: space._id },
    });

    return sendResponse({
      res,
      message: 'Added to favorite parking spaces',
      data: { spaceId },
    });
  } catch {
    return sendError(res, 'Failed to add favorite space', 500);
  }
};

export const removeFavoriteSpace = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spaceId } = req.params;
    await User.findByIdAndUpdate(req.user!._id, {
      $pull: { favoriteSpaces: spaceId },
    });

    return sendResponse({
      res,
      message: 'Removed from favorite parking spaces',
      data: { spaceId },
    });
  } catch {
    return sendError(res, 'Failed to remove favorite space', 500);
  }
};
