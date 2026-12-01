import mongoose, { Document, Schema } from 'mongoose';
import { VehicleType } from './Vehicle.js';

export interface IParkingSpace extends Document {
  _id: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  spaceNumber: string;
  zone: string;
  supportedVehicles: VehicleType[];
  pricing: {
    hourlyRatePaise: number;
    dailyRatePaise: number;
    monthlyRatePaise: number;
  };
  smartPricingEnabled: boolean;
  bufferMinutes: number;
  isCovered: boolean;
  hasEVCharging: boolean;
  isActive: boolean;
  isCorporateAllocated: boolean;
  corporateAllocation?: {
    employeeOnly: boolean;
    nighttimePublicRelease: boolean;
    nighttimeStart: string; // e.g. "19:00"
    nighttimeEnd: string;   // e.g. "08:00"
  };
  averageRating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const parkingSpaceSchema = new Schema<IParkingSpace>(
  {
    facilityId: { type: Schema.Types.ObjectId, ref: 'ParkingFacility', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    spaceNumber: { type: String, required: true, trim: true },
    zone: { type: String, default: 'General' },
    supportedVehicles: {
      type: [String],
      enum: ['hatchback', 'sedan', 'suv', 'two_wheeler', 'ev_car', 'ev_two_wheeler'],
      default: ['hatchback', 'sedan', 'suv', 'ev_car'],
    },
    pricing: {
      hourlyRatePaise: { type: Number, required: true, min: 100 }, // e.g. 4000 = ₹40/hr
      dailyRatePaise: { type: Number, required: true, min: 1000 }, // e.g. 30000 = ₹300/day
      monthlyRatePaise: { type: Number, default: 450000 },
    },
    smartPricingEnabled: { type: Boolean, default: false },
    bufferMinutes: { type: Number, default: 30 },
    isCovered: { type: Boolean, default: true },
    hasEVCharging: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    isCorporateAllocated: { type: Boolean, default: false },
    corporateAllocation: {
      employeeOnly: { type: Boolean, default: false },
      nighttimePublicRelease: { type: Boolean, default: false },
      nighttimeStart: { type: String, default: '19:00' },
      nighttimeEnd: { type: String, default: '08:00' },
    },
    averageRating: { type: Number, default: 4.8, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

parkingSpaceSchema.index({ facilityId: 1, spaceNumber: 1 });

export const ParkingSpace = mongoose.model<IParkingSpace>('ParkingSpace', parkingSpaceSchema);
