import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType =
  | 'booking_confirmed'
  | 'checkin_reminder'
  | 'checked_in'
  | 'checkout_reminder'
  | 'booking_cancelled'
  | 'overstay_alert'
  | 'listing_approved'
  | 'payment_received'
  | 'system';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  metadata?: {
    bookingId?: string;
    spaceId?: string;
    facilityId?: string;
    actionUrl?: string;
  };
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'booking_confirmed',
        'checkin_reminder',
        'checked_in',
        'checkout_reminder',
        'booking_cancelled',
        'overstay_alert',
        'listing_approved',
        'payment_received',
        'system',
      ],
      required: true,
    },
    metadata: {
      bookingId: { type: String },
      spaceId: { type: String },
      facilityId: { type: String },
      actionUrl: { type: String },
    },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
