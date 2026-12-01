import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { ALL_ROLES, ROLES, UserRole } from '../config/rbac.js';

export type { UserRole };
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type AccountStatus = 'active' | 'suspended' | 'deactivated';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  password?: string;
  phone: string;
  roles: UserRole[];
  activeRole: UserRole;
  accountStatus: AccountStatus;
  verificationStatus: VerificationStatus;
  organizationId?: mongoose.Types.ObjectId;
  organizationName?: string;
  assignedFacilities: mongoose.Types.ObjectId[];
  favoriteSpaces: mongoose.Types.ObjectId[];
  permissionOverrides: {
    grant: string[];
    revoke: string[];
  };
  tokenVersion: number;
  profileImage?: string;
  bankDetails?: {
    accountHolder?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
  };
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, required: true, trim: true },
    roles: {
      type: [String],
      enum: ALL_ROLES,
      default: [ROLES.DRIVER],
    },
    activeRole: {
      type: String,
      enum: ALL_ROLES,
      default: ROLES.DRIVER,
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'deactivated'],
      default: 'active',
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'verified',
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      index: true,
    },
    organizationName: { type: String, default: '' },
    assignedFacilities: [
      {
        type: Schema.Types.ObjectId,
        ref: 'ParkingFacility',
      },
    ],
    favoriteSpaces: [
      {
        type: Schema.Types.ObjectId,
        ref: 'ParkingSpace',
      },
    ],
    permissionOverrides: {
      grant: { type: [String], default: [] },
      revoke: { type: [String], default: [] },
    },
    tokenVersion: { type: Number, default: 0 },
    profileImage: { type: String, default: '' },
    bankDetails: {
      accountHolder: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      upiId: { type: String, default: '' },
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
