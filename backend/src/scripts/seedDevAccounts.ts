import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { ROLES } from '../config/rbac.js';
import {
  User,
  Organization,
  ParkingFacility,
  ParkingSpace,
} from '../models/index.js';

/**
 * Non-destructive Development Helper:
 * - Preserves all existing user accounts and facilities
 * - Repairs any corporate facility slot count mismatch (e.g. creates missing CP-2..CP-N slots)
 * - Upserts 5 development-only role accounts (DRIVER, PARKING_OWNER, CORPORATE_MANAGER, SECURITY_GUARD, ADMIN)
 * - Refuses to run when NODE_ENV === 'production'
 */
async function seedDevAccounts() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('[Seed Dev] Refusing to create development accounts in production.');
  }

  await connectDB();

  // 1. Repair existing corporate facilities where totalSlots > actual spaces count
  const corpFacilities = await ParkingFacility.find({ type: { $in: ['corporate', 'commercial'] } });
  for (const fac of corpFacilities) {
    const existingSpaces = await ParkingSpace.find({ facilityId: fac._id });
    if (fac.address?.area?.toLowerCase().includes('whitefield')) {
      fac.location = { type: 'Point', coordinates: [77.7499, 12.9698] };
    }
    const missingCount = (fac.totalSlots || 0) - existingSpaces.length;
    if (missingCount > 0) {
      const toCreate = [];
      for (let i = existingSpaces.length + 1; i <= fac.totalSlots; i++) {
        toCreate.push({
          facilityId: fac._id,
          ownerId: fac.ownerId,
          spaceNumber: `CP-${i}`,
          zone: 'Basement 1',
          supportedVehicles: ['hatchback', 'sedan', 'suv', 'ev_car'],
          pricing: {
            hourlyRatePaise: 5000,
            dailyRatePaise: 40000,
            monthlyRatePaise: 450000,
          },
          bufferMinutes: 15,
          isCovered: true,
          hasEVCharging: i <= 2,
          isActive: true,
          isCorporateAllocated: true,
          corporateAllocation: {
            employeeOnly: false,
            nighttimePublicRelease: true,
            nighttimeStart: '19:00',
            nighttimeEnd: '08:00',
          },
        });
      }
      await ParkingSpace.insertMany(toCreate);
      console.log(`[Seed Dev] Synced ${toCreate.length} corporate slots for "${fac.name}".`);
    }
    await fac.save();
  }

  // 2. Upsert 5 development-only role accounts without removing real user accounts
  const devPassword = 'password123';

  const upsertUser = async (spec: {
    name: string;
    email: string;
    phone: string;
    roles: string[];
    activeRole: string;
  }) => {
    let u = await User.findOne({ email: spec.email });
    if (!u) {
      u = await User.create({
        ...spec,
        password: devPassword,
        accountStatus: 'active',
        verificationStatus: 'verified',
      });
    }
    return u;
  };

  await upsertUser({
    name: 'Aarav Sharma (Dev Driver)',
    email: 'driver@parkshare.in',
    phone: '9876543210',
    roles: [ROLES.DRIVER],
    activeRole: ROLES.DRIVER,
  });

  await upsertUser({
    name: 'Priya Narayanan (Dev Owner)',
    email: 'owner.residential@parkshare.in',
    phone: '9876543211',
    roles: [ROLES.PARKING_OWNER],
    activeRole: ROLES.PARKING_OWNER,
  });

  const devCorpMgr = await upsertUser({
    name: 'Rajesh Kulkarni (Dev Corporate Mgr)',
    email: 'corporate.manager@parkshare.in',
    phone: '9876543213',
    roles: [ROLES.CORPORATE_MANAGER],
    activeRole: ROLES.CORPORATE_MANAGER,
  });

  const devGuard = await upsertUser({
    name: 'Ramesh Bahadur (Dev Security Guard)',
    email: 'guard.whitefield@parkshare.in',
    phone: '9876543214',
    roles: [ROLES.SECURITY_GUARD],
    activeRole: ROLES.SECURITY_GUARD,
  });

  await upsertUser({
    name: 'System Administrator (Dev Admin)',
    email: 'admin@parkshare.in',
    phone: '9876543215',
    roles: [ROLES.ADMIN, ROLES.DRIVER, ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.SECURITY_GUARD],
    activeRole: ROLES.ADMIN,
  });

  // Ensure an organization + corporate campus exists & assign guard to all corporate facilities without removing existing owners
  let devOrg = await Organization.findOne({ registrationNumber: 'CIN-DEV-TECHPARK-01' });
  if (!devOrg) {
    devOrg = await Organization.create({
      name: 'Prestige Tech Campus Org',
      registrationNumber: 'CIN-DEV-TECHPARK-01',
      contactEmail: 'corporate.manager@parkshare.in',
      contactPhone: '9876543213',
      address: 'Whitefield ITPL Road, Bengaluru',
      onboardingStatus: 'approved',
      requestedBy: devCorpMgr._id,
      managers: [devCorpMgr._id],
    });
  }
  if (!devCorpMgr.organizationId) {
    devCorpMgr.organizationId = devOrg._id;
    devCorpMgr.organizationName = devOrg.name;
    await devCorpMgr.save();
  }

  let devCampus = await ParkingFacility.findOne({ name: 'Prestige Tech Park – Gate 3 (Dev)' });
  if (!devCampus) {
    devCampus = await ParkingFacility.create({
      name: 'Prestige Tech Park – Gate 3 (Dev)',
      type: 'corporate',
      ownerId: devCorpMgr._id,
      corporateManagerId: devCorpMgr._id,
      organizationId: devOrg._id,
      assignedGuards: [devGuard._id],
      address: {
        street: 'ITPL Main Road, Whitefield',
        area: 'Whitefield',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560066',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.7499, 12.9698] },
      totalSlots: 6,
      amenities: ['covered', 'cctv', 'ev_charging', 'security_guard', 'barrier_gate'],
      verificationStatus: 'approved',
      isActive: true,
    });

    await ParkingSpace.insertMany(
      Array.from({ length: 6 }, (_, i) => ({
        facilityId: devCampus!._id,
        ownerId: devCorpMgr._id,
        spaceNumber: `PTP-${i + 1}`,
        zone: 'Basement 1',
        supportedVehicles: ['hatchback', 'sedan', 'suv', 'ev_car'],
        pricing: { hourlyRatePaise: 5000, dailyRatePaise: 35000, monthlyRatePaise: 450000 },
        bufferMinutes: 15,
        isCovered: true,
        hasEVCharging: i < 2,
        isActive: true,
        isCorporateAllocated: true,
        corporateAllocation: {
          employeeOnly: i >= 4,
          nighttimePublicRelease: true,
          nighttimeStart: '19:00',
          nighttimeEnd: '08:00',
        },
      }))
    );
  }

  // Assign devGuard to devCampus and any corporate campus lacking guards so guard dashboard works immediately
  const allCorpFacs = await ParkingFacility.find({ type: { $in: ['corporate', 'commercial'] } });
  for (const cf of allCorpFacs) {
    if (!cf.assignedGuards || cf.assignedGuards.length === 0) {
      cf.assignedGuards = [devGuard._id];
      await cf.save();
    }
    if (cf.assignedGuards.some((g) => g.toString() === devGuard._id.toString())) {
      await User.findByIdAndUpdate(devGuard._id, {
        $addToSet: { assignedFacilities: cf._id },
      });
    }
  }

  console.log('[Seed Dev] Development accounts and corporate/guard bindings ready.');
  await mongoose.disconnect();
}

seedDevAccounts()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Seed Dev] Failed:', err);
    process.exit(1);
  });
