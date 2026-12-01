import mongoose, { Document, Schema } from 'mongoose';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet' | 'demo_payment';
export type PaymentGatewayStatus = 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';

export interface IPayment extends Document {
  _id: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  orderId: string;
  paymentId?: string;
  signature?: string;
  amountPaise: number;
  currency: string;
  status: PaymentGatewayStatus;
  method: PaymentMethod;
  idempotencyKey: string;
  refundDetails?: {
    refundId: string;
    amountPaise: number;
    reason: string;
    processedAt: Date;
  };
  rawResponse?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orderId: { type: String, required: true, unique: true, index: true },
    paymentId: { type: String, sparse: true, index: true },
    signature: { type: String },
    amountPaise: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'failed', 'refunded'],
      default: 'created',
      index: true,
    },
    method: {
      type: String,
      enum: ['upi', 'card', 'netbanking', 'wallet', 'demo_payment'],
      default: 'demo_payment',
    },
    idempotencyKey: { type: String, required: true, unique: true },
    refundDetails: {
      refundId: { type: String },
      amountPaise: { type: Number },
      reason: { type: String },
      processedAt: { type: Date },
    },
    rawResponse: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
