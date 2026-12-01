import mongoose, { Document, Schema } from 'mongoose';

export type OrganizationStatus = 'pending' | 'approved' | 'rejected';

export interface IOrganization extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  registrationNumber: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  onboardingStatus: OrganizationStatus;
  requestedBy: mongoose.Types.ObjectId;
  managers: mongoose.Types.ObjectId[];
  adminNotes?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const organizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, trim: true },
    registrationNumber: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    onboardingStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    managers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    adminNotes: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export const Organization = mongoose.model<IOrganization>('Organization', organizationSchema);
