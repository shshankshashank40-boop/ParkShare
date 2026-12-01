import mongoose, { Document, Schema } from 'mongoose';

export type DisputeReason =
  | 'space_occupied'
  | 'access_denied'
  | 'damage'
  | 'incorrect_amenities'
  | 'overcharge'
  | 'other';

export type DisputeStatus = 'open' | 'under_investigation' | 'resolved' | 'closed';

export interface IDispute extends Document {
  _id: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  raisedBy: mongoose.Types.ObjectId;
  againstUser: mongoose.Types.ObjectId;
  reason: DisputeReason;
  description: string;
  status: DisputeStatus;
  resolution?: string;
  resolvedBy?: mongoose.Types.ObjectId;
  refundGrantedPaise?: number;
  createdAt: Date;
  updatedAt: Date;
}

const disputeSchema = new Schema<IDispute>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    raisedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    againstUser: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reason: {
      type: String,
      enum: ['space_occupied', 'access_denied', 'damage', 'incorrect_amenities', 'overcharge', 'other'],
      required: true,
    },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ['open', 'under_investigation', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    resolution: { type: String, default: '' },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    refundGrantedPaise: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Dispute = mongoose.model<IDispute>('Dispute', disputeSchema);
