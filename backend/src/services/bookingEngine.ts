import crypto from 'crypto';
import mongoose from 'mongoose';
import { Booking, IBooking, BookingStatus } from '../models/Booking.js';
import { ReservationBlock } from '../models/ReservationBlock.js';
import { ParkingSpace } from '../models/ParkingSpace.js';
import { ParkingFacility } from '../models/ParkingFacility.js';
import { AvailabilitySchedule } from '../models/AvailabilitySchedule.js';
import { Payment } from '../models/Payment.js';
import { EarningsLedger } from '../models/EarningsLedger.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { config } from '../config/env.js';

/**
 * Normalizes a timestamp to the floor of a 15-minute interval (UTC)
 */
export const normalizeTo15MinBlock = (date: Date): Date => {
  const d = new Date(date);
  const ms = 15 * 60 * 1000;
  return new Date(Math.floor(d.getTime() / ms) * ms);
};

/**
 * Generates an array of 15-minute UTC intervals between startTime and endTime + bufferMinutes.
 * Half-open interval [start, end)
 */
export const generate15MinBlocks = (
  startTime: Date,
  endTime: Date,
  bufferMinutes = 0
): Date[] => {
  const blocks: Date[] = [];
  const startNormalized = normalizeTo15MinBlock(startTime);
  const endWithBuffer = new Date(endTime.getTime() + bufferMinutes * 60 * 1000);
  const endNormalized = normalizeTo15MinBlock(endWithBuffer);

  let current = new Date(startNormalized.getTime());
  const stepMs = 15 * 60 * 1000;

  while (current.getTime() < endNormalized.getTime()) {
    blocks.push(new Date(current.getTime()));
    current = new Date(current.getTime() + stepMs);
  }

  return blocks;
};

/**
 * Automatically cleans up expired holds older than their holdExpiresAt
 */
export const cleanupExpiredHolds = async (): Promise<number> => {
  const now = new Date();
  const expiredBlocks = await ReservationBlock.find({
    status: 'held',
    holdExpiresAt: { $lt: now },
  });

  if (expiredBlocks.length === 0) return 0;

  const expiredBookingIds = [...new Set(expiredBlocks.map((b) => b.bookingId.toString()))];

  // Mark bookings as expired
  await Booking.updateMany(
    {
      _id: { $in: expiredBookingIds },
      status: 'pending_payment',
    },
    {
      $set: { status: 'expired' },
    }
  );

  // Delete the expired reservation locks so slots are freed
  const result = await ReservationBlock.deleteMany({
    status: 'held',
    holdExpiresAt: { $lt: now },
  });

  return result.deletedCount || 0;
};

/**
 * Validates whether a time range falls within the facility operating hours & space availability
 */
export const validateSlotAvailability = async (
  parkingSpaceId: string,
  startTime: Date,
  endTime: Date
): Promise<{ available: boolean; reason?: string }> => {
  const space = await ParkingSpace.findById(parkingSpaceId);
  if (!space || !space.isActive) {
    return { available: false, reason: 'Parking space is not active or not found' };
  }

  const facility = await ParkingFacility.findById(space.facilityId);
  if (!facility || !facility.isActive || facility.verificationStatus !== 'approved') {
    return { available: false, reason: 'Parking facility is currently not approved or inactive' };
  }

  // Check specific date blocked overrides
  const startDayStr = startTime.toISOString().slice(0, 10);
  const blockedSchedule = await AvailabilitySchedule.findOne({
    parkingSpaceId,
    specificDate: startDayStr,
    isBlocked: true,
  });

  if (blockedSchedule) {
    return { available: false, reason: 'Owner has marked this date as blocked for personal use' };
  }

  // Check recurring schedule if configured
  const dayOfWeek = startTime.getUTCDay();
  const recurringSchedules = await AvailabilitySchedule.find({
    parkingSpaceId,
    dayOfWeek,
    isBlocked: false,
  });

  if (recurringSchedules.length > 0) {
    const startHour = startTime.getUTCHours() + startTime.getUTCMinutes() / 60;
    const endHour = endTime.getUTCHours() + endTime.getUTCMinutes() / 60;

    let fitsSchedule = false;
    for (const sched of recurringSchedules) {
      const [sH, sM] = sched.startTime.split(':').map(Number);
      const [eH, eM] = sched.endTime.split(':').map(Number);
      const schedStart = sH + sM / 60;
      const schedEnd = eH + eM / 60;

      // Handle overnight schedules or regular same-day schedules
      if (schedEnd > schedStart) {
        if (startHour >= schedStart && endHour <= schedEnd) {
          fitsSchedule = true;
          break;
        }
      } else {
        // Crossing midnight
        fitsSchedule = true;
        break;
      }
    }

    if (!fitsSchedule) {
      return {
        available: false,
        reason: 'Selected time is outside owner-configured listing availability hours',
      };
    }
  }

  return { available: true };
};

/**
 * Calculate pricing strictly on the server (in integer paise)
 */
export const calculateServerPricing = (
  hourlyRatePaise: number,
  dailyRatePaise: number,
  startTime: Date,
  endTime: Date
) => {
  const durationMs = Math.max(endTime.getTime() - startTime.getTime(), 3600000); // minimum 1 hour
  const totalHours = Math.ceil(durationMs / 3600000);

  let baseAmountPaise = 0;
  if (totalHours >= 8 && dailyRatePaise) {
    const days = Math.ceil(totalHours / 24);
    baseAmountPaise = dailyRatePaise * days;
  } else {
    baseAmountPaise = hourlyRatePaise * totalHours;
  }

  // Platform commission (15%)
  const commissionPercent = config.platformCommissionPercent;
  const platformCommissionPaise = Math.round((baseAmountPaise * commissionPercent) / 100);
  const ownerEarningsPaise = baseAmountPaise - platformCommissionPaise;
  const totalAmountPaise = baseAmountPaise;

  return {
    totalHours,
    hourlyRatePaise,
    baseAmountPaise,
    platformCommissionPaise,
    ownerEarningsPaise,
    totalAmountPaise,
  };
};

/**
 * Creates a Temporary Reservation Hold with atomic 15-minute block locks.
 * Guarantees zero double booking even under simultaneous concurrent attempts!
 */
export const createReservationHold = async (params: {
  driverId: string;
  parkingSpaceId: string;
  vehicleSnapshot: any;
  startTime: Date;
  endTime: Date;
}): Promise<{ booking: IBooking; holdBlocks: any[] }> => {
  const { driverId, parkingSpaceId, vehicleSnapshot, startTime, endTime } = params;

  if (endTime.getTime() <= startTime.getTime()) {
    throw new Error('End time must be after start time');
  }

  // Clean up any stale holds first
  await cleanupExpiredHolds();

  // Validate availability against facility & schedule
  const avail = await validateSlotAvailability(parkingSpaceId, startTime, endTime);
  if (!avail.available) {
    throw new Error(avail.reason || 'Slot not available for the requested time');
  }

  const space = await ParkingSpace.findById(parkingSpaceId);
  if (!space) throw new Error('Parking space not found');

  const facility = await ParkingFacility.findById(space.facilityId);
  if (!facility) throw new Error('Parking facility not found');

  const bufferMinutes = space.bufferMinutes || config.defaultBufferMinutes;
  const requiredBlocks = generate15MinBlocks(startTime, endTime, bufferMinutes);

  if (requiredBlocks.length === 0) {
    throw new Error('Invalid reservation duration');
  }

  // Check if any block is already locked by existing confirmed or active holds
  const existingBlock = await ReservationBlock.findOne({
    parkingSpaceId: space._id,
    timeBlock: { $in: requiredBlocks },
    status: { $in: ['held', 'confirmed'] },
  });

  if (existingBlock) {
    throw new Error('This parking space has already been reserved or held by another driver for this time window');
  }

  // Server-side calculated pricing
  const pricing = calculateServerPricing(
    space.pricing.hourlyRatePaise,
    space.pricing.dailyRatePaise,
    startTime,
    endTime
  );

  const holdExpiresAt = new Date(Date.now() + config.reservationHoldMinutes * 60 * 1000);
  const bookingCode = `PK-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const qrPassToken = crypto.randomBytes(32).toString('hex');

  // Create booking object
  const booking = new Booking({
    bookingCode,
    driverId,
    ownerId: space.ownerId,
    parkingSpaceId: space._id,
    facilityId: facility._id,
    vehicleSnapshot,
    startTime,
    endTime,
    bufferMinutes,
    totalHours: pricing.totalHours,
    pricing: {
      ...pricing,
      currency: 'INR',
    },
    status: 'pending_payment',
    holdExpiresAt,
    paymentStatus: 'pending',
    qrAccessPass: {
      token: qrPassToken,
      generatedAt: new Date(),
      expiresAt: new Date(endTime.getTime() + 60 * 60 * 1000), // pass valid 1 hr after end
      isValidated: false,
    },
  });

  // ATOMIC CONCURRENCY ENFORCEMENT:
  // Insert all 15-minute ReservationBlock documents.
  // The unique compound index { parkingSpaceId: 1, timeBlock: 1 } will reject with E11000
  // if another concurrent request inserts even a single overlapping block!
  const blockDocs = requiredBlocks.map((timeBlock) => ({
    parkingSpaceId: space._id,
    timeBlock,
    bookingId: booking._id,
    holdExpiresAt,
    status: 'held',
  }));

  try {
    await ReservationBlock.insertMany(blockDocs, { ordered: true });
  } catch (error: any) {
    // Unique compound index violation E11000
    if (error.code === 11000 || error.message?.includes('duplicate key')) {
      throw new Error('Slot conflict: another booking just reserved this time slot. Please choose another slot.');
    }
    throw error;
  }

  // Save the booking document
  await booking.save();

  await AuditLog.create({
    userId: new mongoose.Types.ObjectId(driverId),
    action: 'BOOKING_HOLD_CREATED',
    resource: 'Booking',
    resourceId: booking._id.toString(),
    details: {
      bookingCode,
      blocksCount: requiredBlocks.length,
      holdExpiresAt,
      totalAmountPaise: pricing.totalAmountPaise,
    },
  });

  return { booking, holdBlocks: blockDocs };
};

/**
 * Confirms payment and transitions booking to 'confirmed'
 */
export const confirmBookingPayment = async (params: {
  bookingId: string;
  orderId: string;
  paymentId: string;
  signature?: string;
  method?: string;
  idempotencyKey?: string;
}): Promise<IBooking> => {
  const { bookingId, orderId, paymentId, signature, method = 'demo_payment', idempotencyKey } = params;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');

  if (booking.status === 'confirmed') {
    // Idempotent return
    return booking;
  }

  if (booking.status !== 'pending_payment') {
    throw new Error(`Cannot confirm payment for booking with status: ${booking.status}`);
  }

  const idemKey = idempotencyKey || `${orderId}_${paymentId}_${bookingId}`;

  // Check duplicate payment
  let payment = await Payment.findOne({ idempotencyKey: idemKey });
  if (!payment) {
    payment = await Payment.create({
      bookingId: booking._id,
      userId: booking.driverId,
      orderId,
      paymentId,
      signature: signature || 'DEMO_SIGNATURE_OK',
      amountPaise: booking.pricing.totalAmountPaise,
      currency: 'INR',
      status: 'captured',
      method: method as any,
      idempotencyKey: idemKey,
      rawResponse: { confirmedAt: new Date() },
    });
  }

  // Transition booking status to 'confirmed'
  booking.status = 'confirmed';
  booking.paymentId = payment._id;
  booking.paymentStatus = 'paid';
  await booking.save();

  // Update reservation blocks from 'held' to 'confirmed'
  await ReservationBlock.updateMany(
    { bookingId: booking._id },
    { $set: { status: 'confirmed', holdExpiresAt: undefined } }
  );

  // Credit owner earnings ledger
  await EarningsLedger.create({
    ownerId: booking.ownerId,
    bookingId: booking._id,
    facilityId: booking.facilityId,
    grossAmountPaise: booking.pricing.totalAmountPaise,
    commissionAmountPaise: booking.pricing.platformCommissionPaise,
    netEarningsPaise: booking.pricing.ownerEarningsPaise,
    status: 'available',
    description: `Earnings for booking ${booking.bookingCode} (${booking.totalHours} hrs)`,
  });

  // Notify driver
  await Notification.create({
    userId: booking.driverId,
    title: 'Booking Confirmed! 🚗',
    message: `Your parking pass for ${booking.bookingCode} is ready. Present QR pass at entry.`,
    type: 'booking_confirmed',
    metadata: {
      bookingId: booking._id.toString(),
      actionUrl: `/bookings/${booking._id}`,
    },
  });

  // Notify owner
  await Notification.create({
    userId: booking.ownerId,
    title: 'New Reservation Received 🎉',
    message: `Slot booked (${booking.vehicleSnapshot.registrationNumber}) from ${booking.startTime.toLocaleString()} to ${booking.endTime.toLocaleString()}. ₹${(booking.pricing.ownerEarningsPaise / 100).toFixed(0)} added to earnings.`,
    type: 'booking_confirmed',
    metadata: {
      bookingId: booking._id.toString(),
      actionUrl: `/owner/bookings`,
    },
  });

  await AuditLog.create({
    userId: booking.driverId,
    action: 'BOOKING_PAYMENT_CONFIRMED',
    resource: 'Booking',
    resourceId: booking._id.toString(),
    details: { orderId, paymentId, amountPaise: booking.pricing.totalAmountPaise },
  });

  return booking;
};

/**
 * Cancel a booking and release 15-minute slot locks
 */
export const cancelBooking = async (
  bookingId: string,
  userId: string,
  reason: string
): Promise<IBooking> => {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');

  if (['cancelled', 'completed', 'checked_in'].includes(booking.status)) {
    throw new Error(`Cannot cancel a booking with status ${booking.status}`);
  }

  const isDriver = booking.driverId.toString() === userId;
  const isOwner = booking.ownerId.toString() === userId;

  booking.status = 'cancelled';
  booking.cancellationReason = reason;
  booking.cancelledAt = new Date();
  booking.cancelledBy = new mongoose.Types.ObjectId(userId);

  // If paid, calculate refund (full refund if cancelled before start)
  if (booking.paymentStatus === 'paid') {
    booking.refundAmountPaise = booking.pricing.totalAmountPaise;
    booking.paymentStatus = 'refunded';

    // Reverse earnings ledger
    await EarningsLedger.create({
      ownerId: booking.ownerId,
      bookingId: booking._id,
      facilityId: booking.facilityId,
      grossAmountPaise: -booking.pricing.totalAmountPaise,
      commissionAmountPaise: -booking.pricing.platformCommissionPaise,
      netEarningsPaise: -booking.pricing.ownerEarningsPaise,
      status: 'available',
      description: `Reversal for cancelled booking ${booking.bookingCode}`,
    });
  }

  await booking.save();

  // Release reservation blocks immediately
  await ReservationBlock.deleteMany({ bookingId: booking._id });

  // Notifications
  const notifyTarget = isDriver ? booking.ownerId : booking.driverId;
  await Notification.create({
    userId: notifyTarget,
    title: 'Booking Cancelled',
    message: `Booking ${booking.bookingCode} was cancelled: ${reason}`,
    type: 'booking_cancelled',
    metadata: { bookingId: booking._id.toString() },
  });

  return booking;
};
