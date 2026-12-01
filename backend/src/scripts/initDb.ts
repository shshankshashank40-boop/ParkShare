import mongoose from 'mongoose';
import { config } from '../config/env.js';
import {
  User,
  Vehicle,
  Organization,
  PlatformSettings,
  ParkingFacility,
  ParkingSpace,
  AvailabilitySchedule,
  ReservationBlock,
  Booking,
  Payment,
  EarningsLedger,
  Payout,
  Dispute,
  Review,
  Notification,
  AccessLog,
  AuditLog,
  VerificationRequest,
} from '../models/index.js';
import { ROLES } from '../config/rbac.js';

/**
 * Real-World Production Database Initializer
 * - Drops any leftover seed/demo data when invoked with `--reset`
 * - Creates every collection and builds all schema/geospatial/concurrency indexes
 * - Optionally creates an Administrator account ONLY if ADMIN_EMAIL & ADMIN_PASSWORD are provided
 */
async function initDatabase() {
  const shouldReset = process.argv.includes('--reset');

  await mongoose.connect(config.mongoUri);
  const dbName = mongoose.connection.name;
  console.log(`[DB Init] Connected to MongoDB database: ${dbName}`);

  if (shouldReset) {
    console.log(`[DB Init] Resetting database '${dbName}' to clean real-world state...`);
    await mongoose.connection.dropDatabase();
  }

  const models = [
    User,
    Organization,
    PlatformSettings,
    Vehicle,
    ParkingFacility,
    ParkingSpace,
    AvailabilitySchedule,
    ReservationBlock,
    Booking,
    Payment,
    EarningsLedger,
    Payout,
    Dispute,
    Review,
    Notification,
    AccessLog,
    AuditLog,
    VerificationRequest,
  ];

  // Create collections and ensure all indexes (2dsphere, unique compound locks, etc.) exist
  for (const model of models) {
    await model.createCollection();
    await model.syncIndexes();
    console.log(`[DB Init] Collection & indexes ready: ${model.collection.collectionName}`);
  }

  // Optional real Admin bootstrap via environment variables (no hardcoded credentials)
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  const adminName = process.env.ADMIN_NAME?.trim() || 'Platform Administrator';
  const adminPhone = process.env.ADMIN_PHONE?.trim() || '9000000000';

  if (adminEmail && adminPassword) {
    const existing = await User.findOne({ email: adminEmail });
    if (!existing) {
      await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        phone: adminPhone,
        roles: [ROLES.ADMIN, ROLES.DRIVER, ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.SECURITY_GUARD],
        activeRole: ROLES.ADMIN,
        accountStatus: 'active',
        verificationStatus: 'verified',
      });
      console.log(`[DB Init] Provisioned administrator account: ${adminEmail}`);
    } else {
      console.log(`[DB Init] Administrator account already exists: ${adminEmail}`);
    }
  } else {
    console.log('[DB Init] No hardcoded demo users created. Real users can register via /register.');
  }

  await mongoose.disconnect();
  console.log('[DB Init] Database setup complete.');
  process.exit(0);
}

initDatabase().catch((err) => {
  console.error('[DB Init] Failed:', err);
  process.exit(1);
});
