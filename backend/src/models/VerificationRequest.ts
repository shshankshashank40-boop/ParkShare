import mongoose, { Document, Schema } from 'mongoose';

export type VerificationReqStatus = 'pending' | 'under_review' | 'approved' | 'rejected';

export interface IVerificationRequest extends Document {
  _id: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  documents: Array<{
    docType: string;
    fileUrl: string;
    uploadedAt: Date;
  }>;
  status: VerificationReqStatus;
  adminNotes?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const verificationRequestSchema = new Schema<IVerificationRequest>(
  {
    facilityId: { type: Schema.Types.ObjectId, ref: 'ParkingFacility', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    documents: [
      {
        docType: { type: String, default: 'property_tax_or_noc' },
        fileUrl: { type: String, default: '' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    adminNotes: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export const VerificationRequest = mongoose.model<IVerificationRequest>(
  'VerificationRequest',
  verificationRequestSchema
);
