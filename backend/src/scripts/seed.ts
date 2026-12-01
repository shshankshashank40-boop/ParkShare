import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { connectDB } from '../config/db.js';
import {
  User,
  Vehicle,
  Organization,
  ParkingFacility,
  ParkingSpace,
  AvailabilitySchedule,
  ReservationBlock,
  Booking,
  Payment,
  EarningsLedger,
  Review,
  Notification,
  AccessLog,
  AuditLog,
} from '../models/index.js';
import { ROLES } from '../config/rbac.js';

export const seedDatabase = async () => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('[Seed] Refusing to run development seed script in production mode.');
  }

  console.log('[Seed] Starting ParkShare development-only database seeding...');
  await connectDB();

  // Clear collections
  await Promise.all([
    User.deleteMany({}),
    Organization.deleteMany({}),
    Vehicle.deleteMany({}),
    ParkingFacility.deleteMany({}),
    ParkingSpace.deleteMany({}),
    AvailabilitySchedule.deleteMany({}),
    ReservationBlock.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    EarningsLedger.deleteMany({}),
    Review.deleteMany({}),
    Notification.deleteMany({}),
    AccessLog.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
  console.log('[Seed] Cleared existing data.');

  // 1. Create Development-Only Users across all 5 Canonical Roles
  const plainPassword = 'password123';

  const driver = await User.create({
    name: 'Aarav Sharma (Driver)',
    email: 'driver@parkshare.in',
    password: plainPassword,
    phone: '9876543210',
    roles: [ROLES.DRIVER],
    activeRole: ROLES.DRIVER,
    accountStatus: 'active',
    verificationStatus: 'verified',
    bankDetails: {
      accountHolder: 'Aarav Sharma',
      upiId: 'aarav@upi',
      accountNumber: '919876543210',
      ifscCode: 'HDFC0001234',
    },
  });

  const ownerResidential = await User.create({
    name: 'Priya Narayanan (Parking Owner)',
    email: 'owner.residential@parkshare.in',
    password: plainPassword,
    phone: '9876543211',
    roles: [ROLES.PARKING_OWNER],
    activeRole: ROLES.PARKING_OWNER,
    accountStatus: 'active',
    verificationStatus: 'verified',
    bankDetails: {
      accountHolder: 'Priya Narayanan',
      upiId: 'priya.n@upi',
      accountNumber: '919876543211',
      ifscCode: 'ICIC0005678',
    },
  });

  const ownerIndiranagar = await User.create({
    name: 'Vikram Sethi (Villa Owner)',
    email: 'owner.indiranagar@parkshare.in',
    password: plainPassword,
    phone: '9876543212',
    roles: [ROLES.PARKING_OWNER],
    activeRole: ROLES.PARKING_OWNER,
    accountStatus: 'active',
    verificationStatus: 'verified',
    bankDetails: {
      accountHolder: 'Vikram Sethi',
      upiId: 'vikram.sethi@upi',
      accountNumber: '919876543212',
      ifscCode: 'SBIN0009012',
    },
  });

  const corporateManager = await User.create({
    name: 'Rajesh Kulkarni (Corporate Manager)',
    email: 'corporate.manager@parkshare.in',
    password: plainPassword,
    phone: '9876543213',
    roles: [ROLES.CORPORATE_MANAGER],
    activeRole: ROLES.CORPORATE_MANAGER,
    accountStatus: 'active',
    verificationStatus: 'verified',
    organizationName: 'Prestige Tech Management Ltd',
    bankDetails: {
      accountHolder: 'Prestige Tech Management Ltd',
      upiId: 'prestige.corp@upi',
      accountNumber: '919876543213',
      ifscCode: 'KKBK0003456',
    },
  });

  const org = await Organization.create({
    name: 'Prestige Tech Management Ltd',
    registrationNumber: 'CIN-U70109KA2020PTC123456',
    contactEmail: 'corporate.manager@parkshare.in',
    contactPhone: '9876543213',
    address: 'Outer Ring Road, Bengaluru',
    onboardingStatus: 'approved',
    requestedBy: corporateManager._id,
    managers: [corporateManager._id],
  });
  corporateManager.organizationId = org._id;
  await corporateManager.save();

  const securityGuard = await User.create({
    name: 'Ramesh Bahadur (Security Guard)',
    email: 'guard.whitefield@parkshare.in',
    password: plainPassword,
    phone: '9876543214',
    roles: [ROLES.SECURITY_GUARD],
    activeRole: ROLES.SECURITY_GUARD,
    accountStatus: 'active',
    verificationStatus: 'verified',
    organizationId: org._id,
  });

  const admin = await User.create({
    name: 'System Administrator',
    email: 'admin@parkshare.in',
    password: plainPassword,
    phone: '9876543215',
    roles: [ROLES.ADMIN, ROLES.DRIVER, ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.SECURITY_GUARD],
    activeRole: ROLES.ADMIN,
    accountStatus: 'active',
    verificationStatus: 'verified',
  });

  console.log('[Seed] Created development users across all 5 canonical roles.');

  // 2. Create Vehicles for Driver
  const v1 = await Vehicle.create({
    userId: driver._id,
    vehicleType: 'ev_car',
    registrationNumber: 'KA01AB1234',
    brand: 'Tata',
    model: 'Nexon EV',
    color: 'Teal Blue',
    isDefault: true,
  });

  const v2 = await Vehicle.create({
    userId: driver._id,
    vehicleType: 'sedan',
    registrationNumber: 'KA03MN5678',
    brand: 'Hyundai',
    model: 'Verna',
    color: 'Polar White',
    isDefault: false,
  });

  const v3 = await Vehicle.create({
    userId: driver._id,
    vehicleType: 'two_wheeler',
    registrationNumber: 'KA05XY9012',
    brand: 'Ather',
    model: '450X',
    color: 'Mint Green',
    isDefault: false,
  });

  console.log('[Seed] Registered demo vehicles.');

  // 3. Create Facilities across 6 Tech Hubs in Bengaluru
  const facilitySeeds = [
    {
      name: 'Green Glen Residency Driveway [DEMO]',
      type: 'residential',
      ownerId: ownerResidential._id,
      address: {
        street: '14th Cross Road, 4th Block',
        area: 'Koramangala',
        city: 'Bengaluru',
        postalCode: '560034',
        state: 'Karnataka',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.6245, 12.9352] },
      totalSlots: 2,
      amenities: ['covered', 'cctv', 'lighting', 'security_guard'],
      operatingHours: { open: '09:00', close: '19:00', allDay: false },
      instructions: 'Enter gate 2, drive down to independent portico on left.',
    },
    {
      name: '100ft Road Prime Villa Parking [DEMO]',
      type: 'independent_house',
      ownerId: ownerIndiranagar._id,
      address: {
        street: '12th Main Road, HAL 2nd Stage',
        area: 'Indiranagar',
        city: 'Bengaluru',
        postalCode: '560038',
        state: 'Karnataka',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.6408, 12.9784] },
      totalSlots: 3,
      amenities: ['covered', 'cctv', 'ev_charging', 'lighting'],
      operatingHours: { open: '08:30', close: '20:30', allDay: false },
      instructions: 'Ring bell or scan QR code on smart gate sensor.',
    },
    {
      name: 'Prestige Tech Park – Sector 4 Corporate Campus [DEMO]',
      type: 'corporate',
      ownerId: corporateManager._id,
      corporateManagerId: corporateManager._id,
      organizationId: org._id,
      assignedGuards: [securityGuard._id],
      address: {
        street: 'Outer Ring Road, Marathahalli-Sarjapur',
        area: 'Whitefield',
        city: 'Bengaluru',
        postalCode: '560103',
        state: 'Karnataka',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.6946, 12.9372] },
      totalSlots: 6,
      amenities: ['covered', 'cctv', 'ev_charging', 'security_guard', 'barrier_gate', 'wheelchair_accessible'],
      operatingHours: { open: '00:00', close: '23:59', allDay: true },
      instructions: 'Gate 3 security check. Scan ParkShare QR digital pass for barrier open.',
    },
    {
      name: 'Electronic City Phase 1 Tech Haven [DEMO]',
      type: 'commercial',
      ownerId: corporateManager._id,
      address: {
        street: 'Hosur Road, Near Infosys Gate 1',
        area: 'Electronic City',
        city: 'Bengaluru',
        postalCode: '560100',
        state: 'Karnataka',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.677, 12.8399] },
      totalSlots: 4,
      amenities: ['covered', 'cctv', 'security_guard', 'lighting'],
      operatingHours: { open: '00:00', close: '23:59', allDay: true },
      instructions: 'Basement Level 1. Designated visitor stalls.',
    },
    {
      name: 'HSR Layout Sector 1 Quiet Driveway [DEMO]',
      type: 'residential',
      ownerId: ownerResidential._id,
      address: {
        street: '27th Main Road, Sector 1',
        area: 'HSR Layout',
        city: 'Bengaluru',
        postalCode: '560102',
        state: 'Karnataka',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.6446, 12.9121] },
      totalSlots: 2,
      amenities: ['cctv', 'lighting'],
      operatingHours: { open: '09:00', close: '18:00', allDay: false },
      instructions: 'Paved front driveway. Please park within marked yellow line.',
    },
    {
      name: 'Manyata Embassy Tech Park – Gate 4 [DEMO]',
      type: 'corporate',
      ownerId: corporateManager._id,
      address: {
        street: 'Nagavara Outer Ring Road',
        area: 'Manyata Tech Park',
        city: 'Bengaluru',
        postalCode: '560045',
        state: 'Karnataka',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.6206, 13.0507] },
      totalSlots: 5,
      amenities: ['covered', 'cctv', 'ev_charging', 'security_guard', 'barrier_gate'],
      operatingHours: { open: '18:00', close: '09:00', allDay: false },
      instructions: 'Nighttime public parking zone in Multi-Level Car Park Basement.',
    },
  ];

  const createdFacilities: any[] = [];
  for (const fSeed of facilitySeeds) {
    const fac = await ParkingFacility.create({
      ...fSeed,
      ...(fSeed.type === 'corporate' || fSeed.type === 'commercial' ? { organizationId: org._id } : {}),
      verificationStatus: 'approved',
      isActive: true,
      societyOrBuildingApproval: true,
    });
    if (fSeed.assignedGuards?.includes(securityGuard._id)) {
      await User.findByIdAndUpdate(securityGuard._id, {
        $addToSet: { assignedFacilities: fac._id },
      });
    }
    createdFacilities.push(fac);
  }

  console.log(`[Seed] Created ${createdFacilities.length} facilities across Bengaluru.`);

  // 4. Create At Least 20 Parking Spaces
  const createdSpaces: any[] = [];
  let spaceIndex = 1;

  for (const fac of createdFacilities) {
    const slotsCount = fac.totalSlots || 3;
    for (let s = 1; s <= slotsCount; s++) {
      const isCorp = fac.type === 'corporate';
      const hourlyRatePaise = isCorp ? 4000 : fac.address.area === 'Indiranagar' ? 6000 : 4500;
      const dailyRatePaise = hourlyRatePaise * 7;

      const sp = await ParkingSpace.create({
        facilityId: fac._id,
        ownerId: fac.ownerId,
        spaceNumber: isCorp ? `P-${s}` : `Driveway Slot #${s}`,
        zone: isCorp ? (s <= 3 ? 'Zone A (Visitor)' : 'Basement 1') : 'Ground Driveway',
        supportedVehicles: ['hatchback', 'sedan', 'suv', 'ev_car', 'two_wheeler'],
        pricing: {
          hourlyRatePaise,
          dailyRatePaise,
          monthlyRatePaise: dailyRatePaise * 20,
        },
        bufferMinutes: isCorp ? 15 : 30,
        isCovered: s % 2 === 1,
        hasEVCharging: s === 1 && (fac.amenities.includes('ev_charging')),
        averageRating: 4.8,
        reviewCount: 3,
        isActive: true,
        isCorporateAllocated: isCorp,
        corporateAllocation: {
          employeeOnly: false,
          nighttimePublicRelease: isCorp,
          nighttimeStart: '19:00',
          nighttimeEnd: '08:00',
        },
      });

      // Weekly availability schedule
      for (let day = 0; day <= 6; day++) {
        await AvailabilitySchedule.create({
          parkingSpaceId: sp._id,
          dayOfWeek: day,
          startTime: fac.operatingHours?.open || '00:00',
          endTime: fac.operatingHours?.close || '23:59',
          isRecurring: true,
          isBlocked: false,
        });
      }

      createdSpaces.push(sp);
      spaceIndex++;
    }
  }

  console.log(`[Seed] Created ${createdSpaces.length} physical parking spaces with availability schedules.`);

  // 5. Create Sample Bookings (Confirmed, Checked-In, Completed)
  const now = new Date();

  // Booking 1: Confirmed upcoming booking with digital QR pass
  const booking1Start = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const booking1End = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const targetSpace1 = createdSpaces[0];

  const booking1 = await Booking.create({
    bookingCode: `PK-20261129-8472`,
    driverId: driver._id,
    ownerId: targetSpace1.ownerId,
    parkingSpaceId: targetSpace1._id,
    facilityId: targetSpace1.facilityId,
    vehicleId: v1._id,
    vehicleSnapshot: {
      registrationNumber: v1.registrationNumber,
      brand: v1.brand,
      model: v1.model,
      vehicleType: v1.vehicleType,
      color: v1.color,
    },
    startTime: booking1Start,
    endTime: booking1End,
    bufferMinutes: 30,
    totalHours: 3,
    pricing: {
      hourlyRatePaise: targetSpace1.pricing.hourlyRatePaise,
      baseAmountPaise: targetSpace1.pricing.hourlyRatePaise * 3,
      platformCommissionPaise: Math.round(targetSpace1.pricing.hourlyRatePaise * 3 * 0.15),
      ownerEarningsPaise: targetSpace1.pricing.hourlyRatePaise * 3 - Math.round(targetSpace1.pricing.hourlyRatePaise * 3 * 0.15),
      totalAmountPaise: targetSpace1.pricing.hourlyRatePaise * 3,
      currency: 'INR',
    },
    status: 'confirmed',
    paymentStatus: 'paid',
    qrAccessPass: {
      token: crypto.randomBytes(32).toString('hex'),
      generatedAt: now,
      expiresAt: new Date(booking1End.getTime() + 60 * 60 * 1000),
      isValidated: false,
    },
  });

  // Lock reservation blocks for booking 1
  const ms15 = 15 * 60 * 1000;
  let currBlock = new Date(Math.floor(booking1Start.getTime() / ms15) * ms15);
  const endBlock = new Date(Math.floor((booking1End.getTime() + 30 * 60 * 1000) / ms15) * ms15);
  while (currBlock.getTime() < endBlock.getTime()) {
    await ReservationBlock.create({
      parkingSpaceId: targetSpace1._id,
      timeBlock: new Date(currBlock),
      bookingId: booking1._id,
      status: 'confirmed',
    });
    currBlock = new Date(currBlock.getTime() + ms15);
  }

  // Booking 2: Checked-In Vehicle (currently inside)
  const targetSpace2 = createdSpaces[1];
  const booking2Start = new Date(now.getTime() - 1 * 60 * 60 * 1000);
  const booking2End = new Date(now.getTime() + 3 * 60 * 60 * 1000);

  const booking2 = await Booking.create({
    bookingCode: `PK-20261129-9123`,
    driverId: driver._id,
    ownerId: targetSpace2.ownerId,
    parkingSpaceId: targetSpace2._id,
    facilityId: targetSpace2.facilityId,
    vehicleId: v2._id,
    vehicleSnapshot: {
      registrationNumber: v2.registrationNumber,
      brand: v2.brand,
      model: v2.model,
      vehicleType: v2.vehicleType,
      color: v2.color,
    },
    startTime: booking2Start,
    endTime: booking2End,
    bufferMinutes: 30,
    totalHours: 4,
    pricing: {
      hourlyRatePaise: targetSpace2.pricing.hourlyRatePaise,
      baseAmountPaise: targetSpace2.pricing.hourlyRatePaise * 4,
      platformCommissionPaise: Math.round(targetSpace2.pricing.hourlyRatePaise * 4 * 0.15),
      ownerEarningsPaise: targetSpace2.pricing.hourlyRatePaise * 4 - Math.round(targetSpace2.pricing.hourlyRatePaise * 4 * 0.15),
      totalAmountPaise: targetSpace2.pricing.hourlyRatePaise * 4,
      currency: 'INR',
    },
    status: 'checked_in',
    checkInTime: booking2Start,
    paymentStatus: 'paid',
    qrAccessPass: {
      token: crypto.randomBytes(32).toString('hex'),
      generatedAt: booking2Start,
      expiresAt: booking2End,
      isValidated: true,
    },
  });

  // Booking 3: Completed past booking with reviews and earnings ledger entry
  const targetSpace3 = createdSpaces[2];
  const booking3Start = new Date(now.getTime() - 26 * 60 * 60 * 1000);
  const booking3End = new Date(now.getTime() - 22 * 60 * 60 * 1000);

  const booking3 = await Booking.create({
    bookingCode: `PK-20261128-4501`,
    driverId: driver._id,
    ownerId: targetSpace3.ownerId,
    parkingSpaceId: targetSpace3._id,
    facilityId: targetSpace3.facilityId,
    vehicleId: v1._id,
    vehicleSnapshot: {
      registrationNumber: v1.registrationNumber,
      brand: v1.brand,
      model: v1.model,
      vehicleType: v1.vehicleType,
      color: v1.color,
    },
    startTime: booking3Start,
    endTime: booking3End,
    bufferMinutes: 30,
    totalHours: 4,
    pricing: {
      hourlyRatePaise: targetSpace3.pricing.hourlyRatePaise,
      baseAmountPaise: 24000,
      platformCommissionPaise: 3600, // ₹36
      ownerEarningsPaise: 20400,     // ₹204
      totalAmountPaise: 24000,       // ₹240
      currency: 'INR',
    },
    status: 'completed',
    checkInTime: booking3Start,
    checkOutTime: booking3End,
    paymentStatus: 'paid',
    qrAccessPass: {
      token: crypto.randomBytes(32).toString('hex'),
      generatedAt: booking3Start,
      expiresAt: booking3End,
      isValidated: true,
    },
  });

  // Credit ledger for completed booking 3
  await EarningsLedger.create({
    ownerId: targetSpace3.ownerId,
    bookingId: booking3._id,
    facilityId: targetSpace3.facilityId,
    grossAmountPaise: 24000,
    commissionAmountPaise: 3600,
    netEarningsPaise: 20400,
    status: 'available',
    description: `Earnings for booking ${booking3.bookingCode} (4 hrs in Koramangala)`,
  });

  // Additional completed booking and earnings for Residential Owner
  const bookingResStart = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const bookingResEnd = new Date(now.getTime() - 40 * 60 * 60 * 1000);
  const bookingRes = await Booking.create({
    bookingCode: `PK-20261127-1044`,
    driverId: driver._id,
    ownerId: ownerResidential._id,
    parkingSpaceId: targetSpace1._id,
    facilityId: targetSpace1.facilityId,
    vehicleSnapshot: {
      registrationNumber: v1.registrationNumber,
      brand: v1.brand,
      model: v1.model,
      vehicleType: v1.vehicleType,
    },
    startTime: bookingResStart,
    endTime: bookingResEnd,
    bufferMinutes: 30,
    totalHours: 8,
    pricing: {
      hourlyRatePaise: 4000,
      baseAmountPaise: 32000,
      platformCommissionPaise: 4800,
      ownerEarningsPaise: 27200, // ₹272
      totalAmountPaise: 32000,
      currency: 'INR',
    },
    status: 'completed',
    paymentStatus: 'paid',
    qrAccessPass: {
      token: crypto.randomBytes(32).toString('hex'),
      generatedAt: bookingResStart,
      expiresAt: bookingResEnd,
      isValidated: true,
    },
  });

  await EarningsLedger.create({
    ownerId: ownerResidential._id,
    bookingId: bookingRes._id,
    facilityId: targetSpace1.facilityId,
    grossAmountPaise: 32000,
    commissionAmountPaise: 4800,
    netEarningsPaise: 27200,
    status: 'available',
    description: `Earnings for 8-hour residential booking ${bookingRes.bookingCode}`,
  });

  // Additional completed booking and earnings for Villa Owner (Indiranagar)
  const bookingVillaStart = new Date(now.getTime() - 72 * 60 * 60 * 1000);
  const bookingVillaEnd = new Date(now.getTime() - 66 * 60 * 60 * 1000);
  const bookingVilla = await Booking.create({
    bookingCode: `PK-20261126-7890`,
    driverId: driver._id,
    ownerId: ownerIndiranagar._id,
    parkingSpaceId: createdSpaces[2]._id,
    facilityId: createdSpaces[2].facilityId,
    vehicleSnapshot: {
      registrationNumber: v2.registrationNumber,
      brand: v2.brand,
      model: v2.model,
      vehicleType: v2.vehicleType,
    },
    startTime: bookingVillaStart,
    endTime: bookingVillaEnd,
    bufferMinutes: 30,
    totalHours: 6,
    pricing: {
      hourlyRatePaise: 6000,
      baseAmountPaise: 36000,
      platformCommissionPaise: 5400,
      ownerEarningsPaise: 30600, // ₹306
      totalAmountPaise: 36000,
      currency: 'INR',
    },
    status: 'completed',
    paymentStatus: 'paid',
    qrAccessPass: {
      token: crypto.randomBytes(32).toString('hex'),
      generatedAt: bookingVillaStart,
      expiresAt: bookingVillaEnd,
      isValidated: true,
    },
  });

  await EarningsLedger.create({
    ownerId: ownerIndiranagar._id,
    bookingId: bookingVilla._id,
    facilityId: createdSpaces[2].facilityId,
    grossAmountPaise: 36000,
    commissionAmountPaise: 5400,
    netEarningsPaise: 30600,
    status: 'available',
    description: `Earnings for 6-hour villa booking ${bookingVilla.bookingCode}`,
  });

  // Demo review
  await Review.create({
    bookingId: booking3._id,
    parkingSpaceId: targetSpace3._id,
    facilityId: targetSpace3.facilityId,
    driverId: driver._id,
    rating: 5,
    comment: 'Super easy parking! Spot was clean, covered, and the security guard checked the QR pass immediately.',
    isDemo: true,
  });

  // Gate access log
  await AccessLog.create({
    bookingId: booking3._id,
    bookingCode: booking3.bookingCode,
    guardId: securityGuard._id,
    facilityId: targetSpace3.facilityId,
    action: 'check_in_scan',
    result: 'success',
    vehicleNumber: v1.registrationNumber,
    scannedAt: booking3Start,
  });

  // In-app notifications
  await Notification.create({
    userId: driver._id,
    title: 'Booking Confirmed! 🚗',
    message: 'Your parking pass for PK-20261129-8472 is ready. Present QR pass at entry.',
    type: 'booking_confirmed',
    metadata: { bookingId: booking1._id.toString() },
  });

  await Notification.create({
    userId: ownerResidential._id,
    title: 'New Booking Received 🎉',
    message: 'Slot booked for KA01AB1234. ₹204 added to your earnings ledger.',
    type: 'payment_received',
    metadata: { bookingId: booking1._id.toString() },
  });

  console.log('[Seed] Seed script finished successfully!');
  console.log('================================================================');
  console.log('DEMO CREDENTIALS:');
  console.log('1. Driver:        driver@parkshare.in / password123');
  console.log('2. Owner:         owner.residential@parkshare.in / password123');
  console.log('3. Corporate Mgr: corporate.manager@parkshare.in / password123');
  console.log('4. Guard:         guard.whitefield@parkshare.in / password123');
  console.log('5. Administrator: admin@parkshare.in / password123');
  console.log('================================================================');
};

if (process.argv[1]?.endsWith('seed.ts')) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
