import mongoose, { Document, Schema } from 'mongoose';

export type LedgerStatus = 'pending' | 'available' | 'paid_out';

export interface IEarningsLedger extends Document {
  _id: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  grossAmountPaise: number;
  commissionAmountPaise: number;
  netEarningsPaise: number;
  status: LedgerStatus;
  payoutId?: mongoose.Types.ObjectId;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const earningsLedgerSchema = new Schema<IEarningsLedger>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    facilityId: { type: Schema.Types.ObjectId, ref: 'ParkingFacility', required: true },
    grossAmountPaise: { type: Number, required: true },
    commissionAmountPaise: { type: Number, required: true },
    netEarningsPaise: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'available', 'paid_out'],
      default: 'available',
      index: true,
    },
    payoutId: { type: Schema.Types.ObjectId, ref: 'Payout' },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

earningsLedgerSchema.index({ ownerId: 1, status: 1 });

export const EarningsLedger = mongoose.model<IEarningsLedger>('EarningsLedger', earningsLedgerSchema);
