import mongoose, { Document, Schema } from 'mongoose';

export interface IAvailabilitySchedule extends Document {
  _id: mongoose.Types.ObjectId;
  parkingSpaceId: mongoose.Types.ObjectId;
  dayOfWeek: number; // 0=Sunday, 1=Monday, ..., 6=Saturday. -1 for date-specific
  startTime: string; // "09:00"
  endTime: string;   // "18:30"
  isRecurring: boolean;
  specificDate?: string; // "YYYY-MM-DD"
  isBlocked: boolean; // if true, this block is unavailable (e.g. owner vacation or home use)
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const availabilityScheduleSchema = new Schema<IAvailabilitySchedule>(
  {
    parkingSpaceId: { type: Schema.Types.ObjectId, ref: 'ParkingSpace', required: true, index: true },
    dayOfWeek: { type: Number, required: true, min: -1, max: 6 },
    startTime: { type: String, required: true }, // "HH:mm" 24h
    endTime: { type: String, required: true },   // "HH:mm" 24h
    isRecurring: { type: Boolean, default: true },
    specificDate: { type: String, default: null }, // e.g. "2026-12-01"
    isBlocked: { type: Boolean, default: false },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

availabilityScheduleSchema.index({ parkingSpaceId: 1, dayOfWeek: 1 });
availabilityScheduleSchema.index({ parkingSpaceId: 1, specificDate: 1 });

export const AvailabilitySchedule = mongoose.model<IAvailabilitySchedule>(
  'AvailabilitySchedule',
  availabilityScheduleSchema
);
