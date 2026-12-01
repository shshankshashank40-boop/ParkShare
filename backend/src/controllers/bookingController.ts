import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Booking } from '../models/Booking.js';
import { Vehicle } from '../models/Vehicle.js';
import { Dispute } from '../models/Dispute.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import {
  createReservationHold,
  confirmBookingPayment,
  cancelBooking,
} from '../services/bookingEngine.js';
import {
  createPaymentOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/paymentService.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';
import { ROLES } from '../config/rbac.js';

export const createHold = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const driverId = req.user!._id.toString();
    const { parkingSpaceId, vehicleId, customVehicle, startTime, endTime } = req.body;

    let vehicleSnapshot: any = customVehicle;
    if (vehicleId) {
      const vehicle = await Vehicle.findById(vehicleId);
      if (vehicle) {
        vehicleSnapshot = {
          registrationNumber: vehicle.registrationNumber,
          brand: vehicle.brand,
          model: vehicle.model,
          vehicleType: vehicle.vehicleType,
          color: vehicle.color,
        };
      }
    }

    if (!vehicleSnapshot?.registrationNumber) {
      return sendError(res, 'Vehicle registration information is required to reserve parking', 400);
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    const { booking, holdBlocks } = await createReservationHold({
      driverId,
      parkingSpaceId,
      vehicleSnapshot,
      startTime: start,
      endTime: end,
    });

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Temporary reservation hold created. Please complete payment within 10 minutes.',
      data: {
        booking,
        holdExpiresAt: booking.holdExpiresAt,
        lockedBlocksCount: holdBlocks.length,
      },
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Slot conflict') || error.message.includes('already been reserved') ? 409 : 400;
    return sendError(res, error.message || 'Failed to create reservation hold', statusCode);
  }
};

export const initiatePayment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bookingId } = req.params;
    const booking = await Booking.findById(bookingId);

    if (!booking) return sendError(res, 'Booking not found', 404);
    if (booking.status !== 'pending_payment') {
      return sendError(res, `Booking is already in '${booking.status}' status`, 400);
    }

    if (booking.holdExpiresAt && booking.holdExpiresAt.getTime() < Date.now()) {
      booking.status = 'expired';
      await booking.save();
      return sendError(res, 'Reservation hold has expired. Please reserve the slot again.', 410);
    }

    const orderResult = await createPaymentOrder({
      amountPaise: booking.pricing.totalAmountPaise,
      receipt: booking.bookingCode,
      notes: {
        bookingCode: booking.bookingCode,
        driverId: booking.driverId.toString(),
      },
    });

    return sendResponse({
      res,
      message: 'Payment order generated',
      data: {
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        orderId: orderResult.orderId,
        amountPaise: orderResult.amountPaise,
        currency: orderResult.currency,
        provider: orderResult.provider,
        keyId: orderResult.keyId,
        isDemoMode: orderResult.provider === 'demo_provider',
      },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to initiate payment', 500);
  }
};

export const verifyPayment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bookingId } = req.params;
    const { orderId, paymentId, signature, method, idempotencyKey } = req.body;

    const isValid = verifyPaymentSignature({ orderId, paymentId, signature });
    if (!isValid) {
      return sendError(res, 'Invalid payment signature verification failed', 400);
    }

    const booking = await confirmBookingPayment({
      bookingId,
      orderId,
      paymentId,
      signature,
      method: method || 'demo_payment',
      idempotencyKey,
    });

    return sendResponse({
      res,
      message: 'Payment successfully verified! Your parking booking is confirmed.',
      data: { booking },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Payment confirmation failed', 500);
  }
};

export const getBookingDetails = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id)
      .populate('facilityId')
      .populate('parkingSpaceId')
      .populate('driverId', 'name email phone')
      .populate('ownerId', 'name email phone');

    if (!booking) return sendError(res, 'Booking not found', 404);

    const userId = req.user!._id.toString();
    const isDriver = booking.driverId._id?.toString() === userId;
    const isOwner = booking.ownerId._id?.toString() === userId;
    const isAdmin = req.user!.activeRole === ROLES.ADMIN;
    const isGuard = req.user!.activeRole === ROLES.SECURITY_GUARD;

    if (!isDriver && !isOwner && !isAdmin && !isGuard) {
      return sendError(res, 'Unauthorized to view this booking', 403);
    }

    return sendResponse({ res, data: { booking } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch booking details', 500);
  }
};

export const getMyBookings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const driverId = req.user!._id;
    const { status } = req.query;

    const query: any = { driverId };
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate('facilityId', 'name address location images amenities')
      .populate('parkingSpaceId', 'spaceNumber zone isCovered hasEVCharging')
      .sort({ createdAt: -1 });

    return sendResponse({ res, data: { bookings } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch your bookings', 500);
  }
};

export const getOwnerBookings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ownerId = req.user!._id;
    const { status } = req.query;

    const query: any = { ownerId };
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate('facilityId', 'name address')
      .populate('parkingSpaceId', 'spaceNumber zone')
      .populate('driverId', 'name email phone')
      .sort({ createdAt: -1 });

    return sendResponse({ res, data: { bookings } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch owner bookings', 500);
  }
};

export const cancelMyBooking = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reason = 'Cancelled by user' } = req.body;
    const userId = req.user!._id.toString();

    const booking = await cancelBooking(id, userId, reason);

    return sendResponse({
      res,
      message: 'Booking cancelled successfully',
      data: { booking },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to cancel booking', 400);
  }
};

export const getReceipt = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id)
      .populate('facilityId')
      .populate('parkingSpaceId')
      .populate('driverId', 'name email phone')
      .populate('ownerId', 'name email');

    if (!booking) return sendError(res, 'Booking not found', 404);

    const receipt = {
      receiptNumber: `RCP-${booking.bookingCode}`,
      bookingCode: booking.bookingCode,
      date: booking.createdAt,
      driver: {
        name: (booking.driverId as any).name,
        email: (booking.driverId as any).email,
        phone: (booking.driverId as any).phone,
      },
      facility: {
        name: (booking.facilityId as any).name,
        address: (booking.facilityId as any).address,
      },
      slot: {
        spaceNumber: (booking.parkingSpaceId as any).spaceNumber,
        zone: (booking.parkingSpaceId as any).zone,
      },
      vehicle: booking.vehicleSnapshot,
      timing: {
        startTime: booking.startTime,
        endTime: booking.endTime,
        totalHours: booking.totalHours,
      },
      billing: {
        hourlyRateRupees: booking.pricing.hourlyRatePaise / 100,
        subtotalRupees: booking.pricing.baseAmountPaise / 100,
        gstRupees: 0, // inclusive
        totalRupees: booking.pricing.totalAmountPaise / 100,
        currency: 'INR',
        paymentStatus: booking.paymentStatus,
      },
    };

    return sendResponse({ res, data: { receipt } });
  } catch (error: any) {
    return sendError(res, 'Failed to generate receipt', 500);
  }
};

export const handleRazorpayWebhook = async (req: any, res: Response) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const rawBody = JSON.stringify(req.body);

    if (signature && !verifyWebhookSignature(rawBody, signature)) {
      return sendError(res, 'Invalid webhook signature', 400);
    }

    const event = req.body.event;
    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = req.body.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;

      if (orderId && paymentId) {
        const booking = await Booking.findOne({
          $or: [{ 'payment.orderId': orderId }, { bookingCode: paymentEntity?.notes?.bookingCode }],
        });

        if (booking && booking.status === 'pending_payment') {
          await confirmBookingPayment({
            bookingId: booking._id.toString(),
            orderId,
            paymentId,
            method: paymentEntity?.method || 'webhook_captured',
          });
        }
      }
    }

    return res.status(200).json({ status: 'ok' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const raiseBookingDispute = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, description } = req.body;
    const userId = req.user!._id;

    if (!reason || !description || description.trim().length < 10) {
      return sendError(res, 'Please select a reason and provide at least 10 characters of description.', 400);
    }

    const booking = await Booking.findById(id);
    if (!booking) return sendError(res, 'Booking not found', 404);

    const isDriver = booking.driverId.toString() === userId.toString();
    const isOwner = booking.ownerId.toString() === userId.toString();
    if (!isDriver && !isOwner && req.user!.activeRole !== ROLES.ADMIN) {
      return sendError(res, 'Not authorized to raise a dispute for this booking', 403);
    }

    const existingOpen = await Dispute.findOne({
      bookingId: booking._id,
      raisedBy: userId,
      status: { $in: ['open', 'under_investigation'] },
    });
    if (existingOpen) {
      return sendError(res, 'An active dispute already exists for this booking.', 409);
    }

    const againstUser = isDriver ? booking.ownerId : booking.driverId;

    const dispute = await Dispute.create({
      bookingId: booking._id,
      raisedBy: userId,
      againstUser,
      reason,
      description: description.trim(),
      status: 'open',
    });

    // Notify counterparty and admins
    await Notification.create({
      userId: againstUser,
      title: 'Dispute Raised on Booking',
      message: `A dispute (${reason.replace('_', ' ')}) was filed for booking ${booking.bookingCode}.`,
      type: 'system',
      metadata: { bookingId: booking._id.toString() },
    });

    const admins = await User.find({ roles: ROLES.ADMIN }).select('_id');
    if (admins.length > 0) {
      await Notification.insertMany(
        admins.map((admin) => ({
          userId: admin._id,
          title: 'New Platform Dispute Filed',
          message: `Booking ${booking.bookingCode}: ${reason.replace('_', ' ')}`,
          type: 'system',
          metadata: { bookingId: booking._id.toString() },
        }))
      );
    }

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Dispute submitted successfully. Our arbitration team will review it shortly.',
      data: { dispute },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to submit dispute', 500);
  }
};

export const getMyDisputes = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!._id;
    const disputes = await Dispute.find({
      $or: [{ raisedBy: userId }, { againstUser: userId }],
    })
      .populate('bookingId', 'bookingCode startTime endTime status')
      .sort({ createdAt: -1 });

    return sendResponse({ res, data: { disputes } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch disputes', 500);
  }
};
