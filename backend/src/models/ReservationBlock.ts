import mongoose, { Document, Schema } from 'mongoose';

export type BlockStatus = 'held' | 'confirmed' | 'released';

export interface IReservationBlock extends Document {
  _id: mongoose.Types.ObjectId;
  parkingSpaceId: mongoose.Types.ObjectId;
  timeBlock: Date; // Normalized 15-minute UTC window (e.g., 2026-11-29T10:00:00.000Z)
  bookingId: mongoose.Types.ObjectId;
  holdExpiresAt?: Date; // For pending payments
  status: BlockStatus;
  createdAt: Date;
  updatedAt: Date;
}

const reservationBlockSchema = new Schema<IReservationBlock>(
  {
    parkingSpaceId: { type: Schema.Types.ObjectId, ref: 'ParkingSpace', required: true, index: true },
    timeBlock: { type: Date, required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    holdExpiresAt: { type: Date, index: true },
    status: {
      type: String,
      enum: ['held', 'confirmed', 'released'],
      default: 'held',
      index: true,
    },
  },
  { timestamps: true }
);

// CRITICAL UNIQUE COMPOUND INDEX FOR CONCURRENCY LOCK
reservationBlockSchema.index({ parkingSpaceId: 1, timeBlock: 1 }, { unique: true });

export const ReservationBlock = mongoose.model<IReservationBlock>('ReservationBlock', reservationBlockSchema);
