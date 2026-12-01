import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { connectDB } from '../config/db.js';
import {
  User,
  ParkingFacility,
  Organization,
  PlatformSettings,
} from '../models/index.js';
import { normalizeRole, normalizeRoles, ROLES } from '../config/rbac.js';

/**
 * Safe Idempotent RBAC Schema Migration
 * - Preserves all existing user accounts and database records
 * - Normalizes legacy lowercase roles (driver/owner/corporate/guard/admin) -> canonical RBAC roles
 * - Initializes accountStatus, tokenVersion, assignedFacilities, favoriteSpaces, permissionOverrides
 * - Ensures Organization and PlatformSettings collections/indexes exist
 */
export async function migrateRbac() {
  await connectDB();

  const users = await User.find({});
  let migratedUsers = 0;

  for (const user of users) {
    const rawRoles = (user.roles || []) as unknown as string[];
    const normalizedRoles = normalizeRoles(rawRoles);
    const finalRoles = normalizedRoles.length > 0 ? normalizedRoles : [ROLES.DRIVER];

    const normalizedActive = normalizeRole(user.activeRole as unknown as string);
    const finalActive =
      normalizedActive && finalRoles.includes(normalizedActive)
        ? normalizedActive
        : finalRoles[0];

    let changed = false;

    if (JSON.stringify(rawRoles) !== JSON.stringify(finalRoles)) {
      user.roles = finalRoles;
      changed = true;
    }
    if ((user.activeRole as string) !== finalActive) {
      user.activeRole = finalActive;
      changed = true;
    }
    if (!user.accountStatus) {
      user.accountStatus = 'active';
      changed = true;
    }
    if (user.tokenVersion === undefined || user.tokenVersion === null) {
      user.tokenVersion = 0;
      changed = true;
    }
    if (!user.permissionOverrides) {
      user.permissionOverrides = { grant: [], revoke: [] };
      changed = true;
    }
    if (!Array.isArray(user.assignedFacilities)) {
      user.assignedFacilities = [];
      changed = true;
    }
    if (!Array.isArray(user.favoriteSpaces)) {
      user.favoriteSpaces = [];
      changed = true;
    }

    if (changed) {
      await user.save();
      migratedUsers++;
    }
  }

  // Sync facility guard assignments back to user.assignedFacilities
  const facilities = await ParkingFacility.find({ assignedGuards: { $exists: true, $ne: [] } });
  for (const fac of facilities) {
    for (const guardId of fac.assignedGuards) {
      await User.findByIdAndUpdate(guardId, {
        $addToSet: { assignedFacilities: fac._id },
      });
    }
  }

  // Ensure global platform settings & indexes
  await PlatformSettings.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global', commissionPercent: 15, defaultBufferMinutes: 30, overstayGraceMinutes: 15 } },
    { upsert: true, new: true }
  );

  await Promise.all([
    User.syncIndexes(),
    Organization.syncIndexes(),
    ParkingFacility.syncIndexes(),
    PlatformSettings.syncIndexes(),
  ]);

  console.log(`[Migrate RBAC] Completed safely. Migrated ${migratedUsers}/${users.length} user records.`);
  await mongoose.disconnect();
}

if (process.argv[1]?.includes('migrateRbac')) {
  migrateRbac()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Migrate RBAC] Failed:', err);
      process.exit(1);
    });
}
