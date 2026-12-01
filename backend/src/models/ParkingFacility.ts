import mongoose, { Document, Schema } from 'mongoose';

export type FacilityType = 'residential' | 'apartment' | 'independent_house' | 'commercial' | 'corporate' | 'private_lot';
export type ListingStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'suspended';

export interface IParkingFacility extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  type: FacilityType;
  ownerId: mongoose.Types.ObjectId;
  corporateManagerId?: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  address: {
    street: string;
    landmark?: string;
    area: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  location: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
  totalSlots: number;
  assignedGuards: mongoose.Types.ObjectId[];
  verificationStatus: ListingStatus;
  verificationDocuments: Array<{
    docType: string;
    url: string;
    description: string;
  }>;
  societyOrBuildingApproval: boolean;
  operatingHours: {
    open: string;
    close: string;
    allDay: boolean;
  };
  amenities: string[]; // 'covered', 'cctv', 'ev_charging', 'security_guard', 'barrier_gate', 'wheelchair_accessible', 'lighting', 'valet'
  images: string[];
  instructions: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const parkingFacilitySchema = new Schema<IParkingFacility>(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['residential', 'apartment', 'independent_house', 'commercial', 'corporate', 'private_lot'],
      required: true,
      index: true,
    },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    corporateManagerId: { type: Schema.Types.ObjectId, ref: 'User' },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', index: true },
    address: {
      street: { type: String, required: true },
      landmark: { type: String, default: '' },
      area: { type: String, required: true, index: true },
      city: { type: String, required: true, default: 'Bengaluru', index: true },
      state: { type: String, default: 'Karnataka' },
      postalCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
      },
    },
    totalSlots: { type: Number, default: 1, min: 1 },
    assignedGuards: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    verificationStatus: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected', 'suspended'],
      default: 'approved', // default approved for demo seed, editable in UI
      index: true,
    },
    verificationDocuments: [
      {
        docType: { type: String, default: 'utility_bill' },
        url: { type: String, default: '' },
        description: { type: String, default: '' },
      },
    ],
    societyOrBuildingApproval: { type: Boolean, default: true },
    operatingHours: {
      open: { type: String, default: '00:00' },
      close: { type: String, default: '23:59' },
      allDay: { type: Boolean, default: true },
    },
    amenities: {
      type: [String],
      default: ['cctv', 'lighting'],
    },
    images: {
      type: [String],
      default: [],
    },
    instructions: {
      type: String,
      default: 'Present QR entry pass at the security gate for automated or manual check-in.',
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

parkingFacilitySchema.index({ location: '2dsphere' });

export const ParkingFacility = mongoose.model<IParkingFacility>('ParkingFacility', parkingFacilitySchema);
