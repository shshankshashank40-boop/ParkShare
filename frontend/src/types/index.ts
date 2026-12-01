export type UserRole =
  | 'DRIVER'
  | 'PARKING_OWNER'
  | 'CORPORATE_MANAGER'
  | 'SECURITY_GUARD'
  | 'ADMIN';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  roles: UserRole[];
  activeRole: UserRole;
  accountStatus?: 'active' | 'suspended' | 'deactivated';
  verificationStatus: string;
  organizationId?: string;
  organizationName?: string;
  assignedFacilities?: string[];
  favoriteSpaces?: any[];
  permissionOverrides?: {
    grant: string[];
    revoke: string[];
  };
  profileImage?: string;
  bankDetails?: {
    accountHolder?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
  };
}

export interface Vehicle {
  _id: string;
  userId: string;
  vehicleType: 'hatchback' | 'sedan' | 'suv' | 'two_wheeler' | 'ev_car' | 'ev_two_wheeler';
  registrationNumber: string;
  brand: string;
  model: string;
  color: string;
  isDefault: boolean;
}

export interface ParkingFacility {
  _id: string;
  name: string;
  type: 'residential' | 'apartment' | 'independent_house' | 'commercial' | 'corporate' | 'private_lot';
  ownerId: any;
  address: {
    street: string;
    landmark?: string;
    area: string;
    city: string;
    state: string;
    postalCode: string;
  };
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  totalSlots: number;
  amenities: string[];
  images: string[];
  instructions?: string;
  verificationStatus: 'draft' | 'pending' | 'approved' | 'rejected' | 'suspended';
  operatingHours?: {
    open: string;
    close: string;
    allDay: boolean;
  };
  isActive: boolean;
}

export interface ParkingSpace {
  _id: string;
  facilityId: string;
  ownerId: string;
  spaceNumber: string;
  zone: string;
  supportedVehicles: string[];
  pricing: {
    hourlyRatePaise: number;
    dailyRatePaise: number;
    monthlyRatePaise: number;
  };
  smartPricingEnabled: boolean;
  bufferMinutes: number;
  isCovered: boolean;
  hasEVCharging: boolean;
  averageRating: number;
  reviewCount: number;
  corporateAllocation?: {
    employeeOnly: boolean;
    nighttimePublicRelease: boolean;
    nighttimeStart: string;
    nighttimeEnd: string;
  };
  isActive: boolean;
}

export interface RankedSearchResult {
  space: ParkingSpace;
  facility: ParkingFacility;
  distanceKm: number;
  totalPricePaise: number;
  hourlyRatePaise: number;
  score: number;
  recommendationBadges: string[];
  explanation: string;
}

export interface Booking {
  _id: string;
  bookingCode: string;
  driverId: any;
  ownerId: any;
  parkingSpaceId: any;
  facilityId: any;
  vehicleSnapshot: {
    registrationNumber: string;
    brand: string;
    model: string;
    vehicleType: string;
    color?: string;
  };
  startTime: string;
  endTime: string;
  totalHours: number;
  pricing: {
    hourlyRatePaise: number;
    baseAmountPaise: number;
    platformCommissionPaise: number;
    ownerEarningsPaise: number;
    totalAmountPaise: number;
    currency: string;
  };
  status:
  | 'pending_payment'
  | 'confirmed'
  | 'checked_in'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'overstayed';
  holdExpiresAt?: string;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  qrAccessPass: {
    token: string;
    generatedAt: string;
    expiresAt: string;
    isValidated: boolean;
  };
  checkInTime?: string;
  checkOutTime?: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  metadata?: any;
  createdAt: string;
}
