import mongoose, { Document, Schema } from 'mongoose';

export type PayoutStatus = 'processing' | 'completed' | 'failed';
export type PayoutMethod = 'bank_transfer' | 'upi' | 'simulated_demo';

export interface IPayout extends Document {
  _id: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  amountPaise: number;
  payoutMethod: PayoutMethod;
  referenceId: string;
  status: PayoutStatus;
  beneficiaryDetails: {
    accountHolder?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
  };
  notes: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const payoutSchema = new Schema<IPayout>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amountPaise: { type: Number, required: true },
    payoutMethod: {
      type: String,
      enum: ['bank_transfer', 'upi', 'simulated_demo'],
      default: 'simulated_demo',
    },
    referenceId: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['processing', 'completed', 'failed'],
      default: 'completed',
    },
    beneficiaryDetails: {
      accountHolder: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      upiId: { type: String, default: '' },
    },
    notes: { type: String, default: 'Simulated payout for developer demonstration' },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Payout = mongoose.model<IPayout>('Payout', payoutSchema);
