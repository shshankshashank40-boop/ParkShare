import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
  _id: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  parkingSpaceId: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  rating: number; // 1 to 5
  comment: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    parkingSpaceId: { type: Schema.Types.ObjectId, ref: 'ParkingSpace', required: true, index: true },
    facilityId: { type: Schema.Types.ObjectId, ref: 'ParkingFacility', required: true, index: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Review = mongoose.model<IReview>('Review', reviewSchema);
