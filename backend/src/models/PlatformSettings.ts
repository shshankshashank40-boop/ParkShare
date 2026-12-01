import mongoose, { Document, Schema } from 'mongoose';

export interface IPlatformSettings extends Document {
  _id: mongoose.Types.ObjectId;
  key: string;
  commissionPercent: number;
  defaultBufferMinutes: number;
  overstayGraceMinutes: number;
  maintenanceMode: boolean;
  updatedBy?: mongoose.Types.ObjectId;
  updatedAt: Date;
}

const platformSettingsSchema = new Schema<IPlatformSettings>(
  {
    key: { type: String, unique: true, default: 'global' },
    commissionPercent: { type: Number, default: 15, min: 0, max: 50 },
    defaultBufferMinutes: { type: Number, default: 30, min: 0, max: 180 },
    overstayGraceMinutes: { type: Number, default: 15, min: 0, max: 60 },
    maintenanceMode: { type: Boolean, default: false },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const PlatformSettings = mongoose.model<IPlatformSettings>('PlatformSettings', platformSettingsSchema);
