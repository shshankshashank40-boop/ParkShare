import mongoose, { Document, Schema } from 'mongoose';

export type AccessAction = 'check_in_scan' | 'check_out_scan' | 'manual_verification' | 'denied' | 'incident_report';
export type AccessResult = 'success' | 'invalid_token' | 'time_mismatch' | 'already_used' | 'expired' | 'overstay_detected' | 'incident_logged';

export interface IAccessLog extends Document {
  _id: mongoose.Types.ObjectId;
  bookingId?: mongoose.Types.ObjectId;
  bookingCode?: string;
  guardId: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  action: AccessAction;
  result: AccessResult;
  vehicleNumber: string;
  scannedAt: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const accessLogSchema = new Schema<IAccessLog>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', index: true },
    bookingCode: { type: String, index: true },
    guardId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    facilityId: { type: Schema.Types.ObjectId, ref: 'ParkingFacility', required: true, index: true },
    action: {
      type: String,
      enum: ['check_in_scan', 'check_out_scan', 'manual_verification', 'denied', 'incident_report'],
      required: true,
    },
    result: {
      type: String,
      enum: ['success', 'invalid_token', 'time_mismatch', 'already_used', 'expired', 'overstay_detected', 'incident_logged'],
      required: true,
    },
    vehicleNumber: { type: String, required: true },
    scannedAt: { type: Date, default: Date.now },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const AccessLog = mongoose.model<IAccessLog>('AccessLog', accessLogSchema);
