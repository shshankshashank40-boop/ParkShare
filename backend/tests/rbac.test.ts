import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { config } from '../src/config/env.js';
import { signToken } from '../src/utils/jwt.js';
import { ROLES } from '../src/config/rbac.js';
import {
  User,
  Organization,
  ParkingFacility,
  ParkingSpace,
  Booking,
} from '../src/models/index.js';

let app: any;

let driverToken: string;
let dualRoleToken: string;
let dualRoleUserId: string;
let ownerAToken: string;
let ownerBToken: string;
let corpAToken: string;
let corpBToken: string;
let guardAToken: string;
let adminToken: string;

let ownerASpaceId: string;
let ownerAFacilityId: string;
let orgAFacilityId: string;
let orgBFacilityId: string;
let orgASpaceId: string;
let bookingAtOrgBId: string;
let bookingAtOrgBCode: string;

beforeAll(async () => {
  await connectDB('mongodb://127.0.0.1:27017/parkshare_test_rbac');
  await mongoose.connection.dropDatabase();
  await Promise.all([
    User.syncIndexes(),
    Organization.syncIndexes(),
    ParkingFacility.syncIndexes(),
    ParkingSpace.syncIndexes(),
    Booking.syncIndexes(),
  ]);
  app = createApp();

  // 1. Register pure Driver via public API
  const drvRes = await request(app).post('/api/auth/register').send({
    name: 'Strict Driver',
    email: 'rbac_driver@test.in',
    password: 'password123',
    phone: '9800000001',
    roles: [ROLES.DRIVER],
    activeRole: ROLES.DRIVER,
  });
  driverToken = drvRes.body.data.token;

  // 2. Register dual-role Driver + Parking Owner via public API
  const dualRes = await request(app).post('/api/auth/register').send({
    name: 'Dual User',
    email: 'rbac_dual@test.in',
    password: 'password123',
    phone: '9800000002',
    roles: [ROLES.DRIVER, ROLES.PARKING_OWNER],
    activeRole: ROLES.DRIVER,
  });
  dualRoleToken = dualRes.body.data.token;
  dualRoleUserId = dualRes.body.data.user._id;

  // 3. Register Owner A & Owner B
  const ownARes = await request(app).post('/api/auth/register').send({
    name: 'Owner Alpha',
    email: 'rbac_owner_a@test.in',
    password: 'password123',
    phone: '9800000003',
    roles: [ROLES.PARKING_OWNER],
    activeRole: ROLES.PARKING_OWNER,
  });
  ownerAToken = ownARes.body.data.token;

  const ownBRes = await request(app).post('/api/auth/register').send({
    name: 'Owner Beta',
    email: 'rbac_owner_b@test.in',
    password: 'password123',
    phone: '9800000004',
    roles: [ROLES.PARKING_OWNER],
    activeRole: ROLES.PARKING_OWNER,
  });
  ownerBToken = ownBRes.body.data.token;

  // 4. Provision Corporate Manager A (Org A) & Corporate Manager B (Org B)
  const corpAUser = await User.create({
    name: 'Corp Manager A',
    email: 'rbac_corp_a@test.in',
    password: 'password123',
    phone: '9800000005',
    roles: [ROLES.CORPORATE_MANAGER],
    activeRole: ROLES.CORPORATE_MANAGER,
  });
  const orgA = await Organization.create({
    name: 'Alpha Tech Org',
    registrationNumber: 'CIN-ALPHA-1',
    contactEmail: 'rbac_corp_a@test.in',
    contactPhone: '9800000005',
    address: 'Whitefield, Bengaluru',
    onboardingStatus: 'approved',
    requestedBy: corpAUser._id,
    managers: [corpAUser._id],
  });
  corpAUser.organizationId = orgA._id;
  await corpAUser.save();
  corpAToken = signToken({
    userId: corpAUser._id.toString(),
    email: corpAUser.email,
    roles: corpAUser.roles,
    activeRole: corpAUser.activeRole,
    tokenVersion: 0,
  });

  const corpBUser = await User.create({
    name: 'Corp Manager B',
    email: 'rbac_corp_b@test.in',
    password: 'password123',
    phone: '9800000006',
    roles: [ROLES.CORPORATE_MANAGER],
    activeRole: ROLES.CORPORATE_MANAGER,
  });
  const orgB = await Organization.create({
    name: 'Beta Tech Org',
    registrationNumber: 'CIN-BETA-2',
    contactEmail: 'rbac_corp_b@test.in',
    contactPhone: '9800000006',
    address: 'Electronic City, Bengaluru',
    onboardingStatus: 'approved',
    requestedBy: corpBUser._id,
    managers: [corpBUser._id],
  });
  corpBUser.organizationId = orgB._id;
  await corpBUser.save();
  corpBToken = signToken({
    userId: corpBUser._id.toString(),
    email: corpBUser.email,
    roles: corpBUser.roles,
    activeRole: corpBUser.activeRole,
    tokenVersion: 0,
  });

  // 5. Provision Security Guard A (assigned ONLY to Org A facility)
  const guardAUser = await User.create({
    name: 'Guard Alpha',
    email: 'rbac_guard_a@test.in',
    password: 'password123',
    phone: '9800000007',
    roles: [ROLES.SECURITY_GUARD],
    activeRole: ROLES.SECURITY_GUARD,
    organizationId: orgA._id,
  });

  // 6. Provision Admin
  const adminUser = await User.create({
    name: 'Platform Admin',
    email: 'rbac_admin@test.in',
    password: 'password123',
    phone: '9800000008',
    roles: [ROLES.ADMIN],
    activeRole: ROLES.ADMIN,
  });
  adminToken = signToken({
    userId: adminUser._id.toString(),
    email: adminUser.email,
    roles: adminUser.roles,
    activeRole: adminUser.activeRole,
    tokenVersion: 0,
  });

  // 7. Create Owner A's parking space
  const facARes = await request(app)
    .post('/api/parking/facilities')
    .set('Authorization', `Bearer ${ownerAToken}`)
    .send({
      name: 'Owner A Private Bay',
      type: 'residential',
      address: {
        street: '10th Cross',
        area: 'Koramangala',
        city: 'Bengaluru',
        postalCode: '560034',
      },
      spaces: [{ spaceNumber: 'OA-1', hourlyRatePaise: 5000 }],
    });
  ownerAFacilityId = facARes.body.data.facility._id;
  ownerASpaceId = facARes.body.data.spaces[0]._id;

  // 8. Create Org A & Org B corporate facilities
  const orgAFac = await ParkingFacility.create({
    name: 'Alpha Campus Gate',
    type: 'corporate',
    ownerId: corpAUser._id,
    corporateManagerId: corpAUser._id,
    organizationId: orgA._id,
    assignedGuards: [guardAUser._id],
    address: { street: 'ITPL Rd', area: 'Whitefield', city: 'Bengaluru', postalCode: '560066' },
    location: { type: 'Point', coordinates: [77.7, 12.97] },
    totalSlots: 5,
    verificationStatus: 'approved',
    isActive: true,
  });
  orgAFacilityId = orgAFac._id.toString();
  guardAUser.assignedFacilities = [orgAFac._id];
  await guardAUser.save();
  guardAToken = signToken({
    userId: guardAUser._id.toString(),
    email: guardAUser.email,
    roles: guardAUser.roles,
    activeRole: guardAUser.activeRole,
    tokenVersion: 0,
  });

  const orgASpace = await ParkingSpace.create({
    facilityId: orgAFac._id,
    ownerId: corpAUser._id,
    spaceNumber: 'A-1',
    zone: 'Basement 1',
    pricing: { hourlyRatePaise: 4000, dailyRatePaise: 30000, monthlyRatePaise: 400000 },
    isActive: true,
  });
  orgASpaceId = orgASpace._id.toString();

  const orgBFac = await ParkingFacility.create({
    name: 'Beta Tower Campus',
    type: 'corporate',
    ownerId: corpBUser._id,
    corporateManagerId: corpBUser._id,
    organizationId: orgB._id,
    address: { street: 'Hosur Rd', area: 'Electronic City', city: 'Bengaluru', postalCode: '560100' },
    location: { type: 'Point', coordinates: [77.67, 12.84] },
    totalSlots: 5,
    verificationStatus: 'approved',
    isActive: true,
  });
  orgBFacilityId = orgBFac._id.toString();

  const orgBSpace = await ParkingSpace.create({
    facilityId: orgBFac._id,
    ownerId: corpBUser._id,
    spaceNumber: 'B-1',
    zone: 'Basement 1',
    pricing: { hourlyRatePaise: 4000, dailyRatePaise: 30000, monthlyRatePaise: 400000 },
    isActive: true,
  });

  // Create a booking at Org B for Guard A unassigned verification test
  const bkB = await Booking.create({
    bookingCode: 'PK-ORG-B-9999',
    driverId: drvRes.body.data.user._id,
    ownerId: corpBUser._id,
    parkingSpaceId: orgBSpace._id,
    facilityId: orgBFac._id,
    vehicleSnapshot: { registrationNumber: 'KA01BB1234', brand: 'Tata', model: 'Nexon', vehicleType: 'suv' },
    startTime: new Date(Date.now() + 3600000),
    endTime: new Date(Date.now() + 7200000),
    bufferMinutes: 15,
    totalHours: 1,
    pricing: {
      hourlyRatePaise: 4000,
      baseAmountPaise: 4000,
      platformCommissionPaise: 600,
      ownerEarningsPaise: 3400,
      totalAmountPaise: 4000,
    },
    status: 'confirmed',
    paymentStatus: 'paid',
    qrAccessPass: {
      token: 'QR_TOKEN_ORG_B_SECRET',
      expiresAt: new Date(Date.now() + 10800000),
      isValidated: false,
    },
  });
  bookingAtOrgBId = bkB._id.toString();
  bookingAtOrgBCode = bkB.bookingCode;
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('RBAC & Application Security Test Suite', () => {
  it('blocks Driver from accessing Owner APIs (403)', async () => {
    const res1 = await request(app)
      .get('/api/owner/overview')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(res1.status).toBe(403);

    const res2 = await request(app)
      .post('/api/parking/facilities')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ name: 'Unauthorized Lot', type: 'residential', address: { street: 'X', area: 'Y', postalCode: '560001' } });
    expect(res2.status).toBe(403);
  });

  it('blocks Driver from accessing Admin APIs (403)', async () => {
    const res1 = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(res1.status).toBe(403);

    const res2 = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(res2.status).toBe(403);
  });

  it('prevents Owner B from modifying or deleting Owner A parking space (403)', async () => {
    const patchRes = await request(app)
      .patch(`/api/parking/spaces/${ownerASpaceId}`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ pricing: { hourlyRatePaise: 1000 } });
    expect(patchRes.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/parking/spaces/${ownerASpaceId}`)
      .set('Authorization', `Bearer ${ownerBToken}`);
    expect(delRes.status).toBe(403);

    const facDelRes = await request(app)
      .delete(`/api/parking/facilities/${ownerAFacilityId}`)
      .set('Authorization', `Bearer ${ownerBToken}`);
    expect(facDelRes.status).toBe(403);
  });

  it('prevents Corporate Manager A from accessing Organization B facilities, slots, guards or CSV (403)', async () => {
    const analyticsRes = await request(app)
      .get(`/api/corporate/facilities/${orgBFacilityId}/analytics`)
      .set('Authorization', `Bearer ${corpAToken}`);
    expect(analyticsRes.status).toBe(403);

    const bulkRes = await request(app)
      .post(`/api/corporate/facilities/${orgBFacilityId}/bulk-slots`)
      .set('Authorization', `Bearer ${corpAToken}`)
      .send({ zone: 'Rogue Zone', count: 5 });
    expect(bulkRes.status).toBe(403);

    const exportRes = await request(app)
      .get(`/api/corporate/facilities/${orgBFacilityId}/export-csv`)
      .set('Authorization', `Bearer ${corpAToken}`);
    expect(exportRes.status).toBe(403);
  });

  it('prevents Security Guard A from accessing or validating an unassigned facility (403)', async () => {
    const occRes = await request(app)
      .get(`/api/guards/facilities/${orgBFacilityId}/occupancy`)
      .set('Authorization', `Bearer ${guardAToken}`);
    expect(occRes.status).toBe(403);

    const verifyRes = await request(app)
      .post('/api/guards/verify-pass')
      .set('Authorization', `Bearer ${guardAToken}`)
      .send({ tokenOrCode: bookingAtOrgBCode });
    expect(verifyRes.status).toBe(403);

    const checkInRes = await request(app)
      .post('/api/guards/check-in')
      .set('Authorization', `Bearer ${guardAToken}`)
      .send({ bookingId: bookingAtOrgBId });
    expect(checkInRes.status).toBe(403);
  });

  it('rejects unauthorized role switching into ADMIN, CORPORATE_MANAGER, or SECURITY_GUARD (403)', async () => {
    for (const target of [ROLES.ADMIN, ROLES.CORPORATE_MANAGER, ROLES.SECURITY_GUARD]) {
      const res = await request(app)
        .post('/api/auth/switch-role')
        .set('Authorization', `Bearer ${dualRoleToken}`)
        .send({ role: target });
      expect(res.status).toBe(403);
    }

    // Strict Driver account cannot switch into PARKING_OWNER
    const driverToOwnerRes = await request(app)
      .post('/api/auth/switch-role')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ role: ROLES.PARKING_OWNER });
    expect(driverToOwnerRes.status).toBe(403);

    // Default public registration without roles defaults strictly to [DRIVER] only
    const defaultRegRes = await request(app).post('/api/auth/register').send({
      name: 'Single Role Driver',
      email: 'single_role_driver@test.in',
      password: 'password123',
      phone: '9800000099',
    });
    expect(defaultRegRes.status).toBe(201);
    expect(defaultRegRes.body.data.user.roles).toEqual([ROLES.DRIVER]);
    expect(defaultRegRes.body.data.user.activeRole).toBe(ROLES.DRIVER);

    // Switching to authorized PARKING_OWNER role succeeds
    const okRes = await request(app)
      .post('/api/auth/switch-role')
      .set('Authorization', `Bearer ${dualRoleToken}`)
      .send({ role: ROLES.PARKING_OWNER });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.activeRole).toBe(ROLES.PARKING_OWNER);
    const switchedOwnerToken = okRes.body.data.token;

    // Previously in DRIVER mode owner API failed; after switch it succeeds
    const ownerApiRes = await request(app)
      .get('/api/owner/overview')
      .set('Authorization', `Bearer ${switchedOwnerToken}`);
    expect(ownerApiRes.status).toBe(200);
  });

  it('blocks public registration from assigning ADMIN, CORPORATE_MANAGER, or SECURITY_GUARD (403)', async () => {
    for (const privRole of [ROLES.ADMIN, ROLES.CORPORATE_MANAGER, ROLES.SECURITY_GUARD, 'admin']) {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Privilege Escalator',
        email: `priv_${privRole}_${Date.now()}@test.in`,
        password: 'password123',
        phone: '9876500111',
        roles: [privRole],
        activeRole: privRole,
      });
      expect(res.status).toBe(403);
    }
  });

  it('rejects manipulated/tampered JWT role claims and expired authentication tokens (401)', async () => {
    const forgedToken = jwt.sign(
      { userId: dualRoleUserId, email: 'rbac_dual@test.in', roles: [ROLES.ADMIN], activeRole: ROLES.ADMIN },
      'wrong_secret_key'
    );
    const forgedRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${forgedToken}`);
    expect(forgedRes.status).toBe(401);

    const expiredToken = jwt.sign(
      { userId: dualRoleUserId, email: 'rbac_dual@test.in', roles: [ROLES.DRIVER], activeRole: ROLES.DRIVER },
      config.jwtSecret,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);

    // Even a valid-signature token claiming ADMIN for a non-admin DB user fails role validation (403)
    const escalatedClaimToken = jwt.sign(
      { userId: dualRoleUserId, email: 'rbac_dual@test.in', roles: [ROLES.ADMIN], activeRole: ROLES.ADMIN, tokenVersion: 0 },
      config.jwtSecret
    );
    const escalatedRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${escalatedClaimToken}`);
    expect(escalatedRes.status).toBe(403);
  });

  it('immediately revokes access for suspended accounts and revoked roles even with existing JWTs', async () => {
    // Provision user with PARKING_OWNER + DRIVER
    const targetReg = await request(app).post('/api/auth/register').send({
      name: 'Suspend Test User',
      email: 'rbac_suspend@test.in',
      password: 'password123',
      phone: '9876500222',
      roles: [ROLES.PARKING_OWNER, ROLES.DRIVER],
      activeRole: ROLES.PARKING_OWNER,
    });
    const userId = targetReg.body.data.user._id;
    const staleOwnerToken = targetReg.body.data.token;

    // 1. Revoke PARKING_OWNER role via Admin endpoint
    const revokeRes = await request(app)
      .patch(`/api/admin/users/${userId}/access`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roles: [ROLES.DRIVER] });
    expect(revokeRes.status).toBe(200);

    // Stale token is immediately rejected
    const afterRevokeRes = await request(app)
      .get('/api/owner/overview')
      .set('Authorization', `Bearer ${staleOwnerToken}`);
    expect([401, 403]).toContain(afterRevokeRes.status);

    // Re-login as DRIVER gets fresh token
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'rbac_suspend@test.in',
      password: 'password123',
    });
    expect(loginRes.status).toBe(200);
    const freshDriverToken = loginRes.body.data.token;

    // 2. Suspend user via Admin endpoint
    const suspendRes = await request(app)
      .patch(`/api/admin/users/${userId}/access`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ accountStatus: 'suspended' });
    expect(suspendRes.status).toBe(200);

    // Fresh token is immediately blocked
    const afterSuspendRes = await request(app)
      .get('/api/driver/dashboard')
      .set('Authorization', `Bearer ${freshDriverToken}`);
    expect([401, 403]).toContain(afterSuspendRes.status);

    // Subsequent login is also blocked
    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: 'rbac_suspend@test.in',
      password: 'password123',
    });
    expect(blockedLogin.status).toBe(403);
  });

  it('executes authorized operations cleanly for every role without leaking cross-role data', async () => {
    // DRIVER authorized operations
    const drvDash = await request(app)
      .get('/api/driver/dashboard')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(drvDash.status).toBe(200);
    expect(drvDash.body.data.metrics).toBeDefined();

    const favAdd = await request(app)
      .post(`/api/driver/favorites/${orgASpaceId}`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(favAdd.status).toBe(200);

    // PARKING_OWNER authorized operations
    const ownDash = await request(app)
      .get('/api/owner/overview')
      .set('Authorization', `Bearer ${ownerAToken}`);
    expect(ownDash.status).toBe(200);
    expect(ownDash.body.data.stats.totalFacilitiesCount).toBe(1);

    // CORPORATE_MANAGER authorized operations on Org A
    const corpList = await request(app)
      .get('/api/corporate/facilities')
      .set('Authorization', `Bearer ${corpAToken}`);
    expect(corpList.status).toBe(200);
    expect(corpList.body.data.facilities.length).toBe(1);
    expect(corpList.body.data.facilities[0]._id).toBe(orgAFacilityId);

    // SECURITY_GUARD authorized operations on assigned Org A (no earnings/payment leaks)
    const guardFacs = await request(app)
      .get('/api/guards/my-facilities')
      .set('Authorization', `Bearer ${guardAToken}`);
    expect(guardFacs.status).toBe(200);
    expect(guardFacs.body.data.facilities.length).toBe(1);
    expect(guardFacs.body.data.facilities[0]._id).toBe(orgAFacilityId);

    const guardOcc = await request(app)
      .get(`/api/guards/facilities/${orgAFacilityId}/occupancy`)
      .set('Authorization', `Bearer ${guardAToken}`);
    expect(guardOcc.status).toBe(200);

    const guardInc = await request(app)
      .post('/api/guards/incidents')
      .set('Authorization', `Bearer ${guardAToken}`)
      .send({ facilityId: orgAFacilityId, vehicleNumber: 'KA01XX9999', description: 'Tailgating at Gate 3 barrier' });
    expect(guardInc.status).toBe(201);

    // ADMIN authorized operations + Corporate onboarding approval workflow
    const corpReqRes = await request(app)
      .post('/api/corporate/onboarding')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        name: 'Driver Startup Corp',
        registrationNumber: 'CIN-STARTUP-99',
        address: 'Indiranagar, Bengaluru',
      });
    expect(corpReqRes.status).toBe(201);
    const reqOrgId = corpReqRes.body.data.organization._id;

    const adminApproveOrg = await request(app)
      .patch(`/api/admin/corporate-requests/${reqOrgId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved', adminNotes: 'Verified incorporation docs' });
    expect(adminApproveOrg.status).toBe(200);
  });

  it('validates and normalizes vehicle registration plates cleanly for drivers', async () => {
    const hyphenRes = await request(app)
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        vehicleType: 'suv',
        registrationNumber: 'ka-01-ab-1234',
        brand: ' Hyundai ',
        model: ' Creta ',
        color: ' White ',
      });
    expect(hyphenRes.status).toBe(201);
    expect(hyphenRes.body.data.vehicle.registrationNumber).toBe('KA01AB1234');
    expect(hyphenRes.body.data.vehicle.brand).toBe('Hyundai');

    const bhRes = await request(app)
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        vehicleType: 'sedan',
        registrationNumber: '22 BH 1234 AA',
        brand: 'Tata',
        model: 'Nexon',
        color: 'Blue',
      });
    expect(bhRes.status).toBe(201);
    expect(bhRes.body.data.vehicle.registrationNumber).toBe('22BH1234AA');

    const shortDigitsRes = await request(app)
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        vehicleType: 'two_wheeler',
        registrationNumber: 'DL1C123',
        brand: 'Honda',
        model: 'Activa',
        color: 'Black',
      });
    expect(shortDigitsRes.status).toBe(201);
    expect(shortDigitsRes.body.data.vehicle.registrationNumber).toBe('DL1C123');

    const invalidRes = await request(app)
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        vehicleType: 'suv',
        registrationNumber: 'BAD',
        brand: 'Kia',
        model: 'Seltos',
        color: 'Red',
      });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.message).toContain('Invalid registration number format');
    expect(invalidRes.body.message).not.toBe('Validation error');
  });
});
