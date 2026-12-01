import mongoose, { Schema } from 'mongoose';

export type VehicleType = 'hatchback' | 'sedan' | 'suv' | 'two_wheeler' | 'ev_car' | 'ev_two_wheeler';

export interface IVehicle {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  vehicleType: VehicleType;
  registrationNumber: string;
  brand: string;
  model: string;
  color: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleSchema = new Schema<IVehicle>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleType: {
      type: String,
      enum: ['hatchback', 'sedan', 'suv', 'two_wheeler', 'ev_car', 'ev_two_wheeler'],
      required: true,
    },
    registrationNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    brand: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

vehicleSchema.index({ userId: 1, registrationNumber: 1 });

export const Vehicle = mongoose.model<IVehicle>('Vehicle', vehicleSchema);
