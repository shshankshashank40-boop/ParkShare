import mongoose, { Document, Schema } from 'mongoose';

export type BookingStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'checked_in'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'overstayed';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface IBooking extends Document {
  _id: mongoose.Types.ObjectId;
  bookingCode: string;
  driverId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  parkingSpaceId: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  vehicleId?: mongoose.Types.ObjectId;
  vehicleSnapshot: {
    registrationNumber: string;
    brand: string;
    model: string;
    vehicleType: string;
    color?: string;
  };
  startTime: Date; // UTC
  endTime: Date;   // UTC
  bufferMinutes: number;
  totalHours: number;
  pricing: {
    hourlyRatePaise: number;
    baseAmountPaise: number;
    platformCommissionPaise: number;
    ownerEarningsPaise: number;
    totalAmountPaise: number;
    currency: string;
  };
  status: BookingStatus;
  holdExpiresAt?: Date;
  paymentId?: mongoose.Types.ObjectId;
  paymentStatus: PaymentStatus;
  qrAccessPass: {
    token: string;
    generatedAt: Date;
    expiresAt: Date;
    isValidated: boolean;
  };
  checkInTime?: Date;
  checkOutTime?: Date;
  cancellationReason?: string;
  cancelledAt?: Date;
  cancelledBy?: mongoose.Types.ObjectId;
  refundAmountPaise?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parkingSpaceId: { type: Schema.Types.ObjectId, ref: 'ParkingSpace', required: true, index: true },
    facilityId: { type: Schema.Types.ObjectId, ref: 'ParkingFacility', required: true, index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    vehicleSnapshot: {
      registrationNumber: { type: String, required: true, uppercase: true },
      brand: { type: String, required: true },
      model: { type: String, required: true },
      vehicleType: { type: String, required: true },
      color: { type: String, default: '' },
    },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, required: true, index: true },
    bufferMinutes: { type: Number, default: 30 },
    totalHours: { type: Number, required: true },
    pricing: {
      hourlyRatePaise: { type: Number, required: true },
      baseAmountPaise: { type: Number, required: true },
      platformCommissionPaise: { type: Number, required: true },
      ownerEarningsPaise: { type: Number, required: true },
      totalAmountPaise: { type: Number, required: true },
      currency: { type: String, default: 'INR' },
    },
    status: {
      type: String,
      enum: [
        'pending_payment',
        'confirmed',
        'checked_in',
        'completed',
        'cancelled',
        'expired',
        'overstayed',
      ],
      default: 'pending_payment',
      index: true,
    },
    holdExpiresAt: { type: Date, index: true },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    qrAccessPass: {
      token: { type: String, required: true, index: true },
      generatedAt: { type: Date, default: Date.now },
      expiresAt: { type: Date, required: true },
      isValidated: { type: Boolean, default: false },
    },
    checkInTime: { type: Date },
    checkOutTime: { type: Date },
    cancellationReason: { type: String },
    cancelledAt: { type: Date },
    cancelledBy: { type: Schema.Types.ObjectId, ref: 'User' },
    refundAmountPaise: { type: Number, default: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ driverId: 1, createdAt: -1 });
bookingSchema.index({ ownerId: 1, createdAt: -1 });
bookingSchema.index({ parkingSpaceId: 1, startTime: 1, endTime: 1 });

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
