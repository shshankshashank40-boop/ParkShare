import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

// Isolate integration tests in dedicated parkshare_test DB so live user DB is untouched
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/parkshare_test';

import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { signToken } from '../src/utils/jwt.js';
import { User } from '../src/models/User.js';
import { ParkingFacility } from '../src/models/ParkingFacility.js';
import { ParkingSpace } from '../src/models/ParkingSpace.js';
import { Booking } from '../src/models/Booking.js';
import { ReservationBlock } from '../src/models/ReservationBlock.js';

let app: any;
let driverToken: string;
let ownerToken: string;
let adminToken: string;
let testSpaceId: string;
let testFacilityId: string;

beforeAll(async () => {
  await connectDB('mongodb://127.0.0.1:27017/parkshare_test');
  await mongoose.connection.dropDatabase();
  await Promise.all([
    User.syncIndexes(),
    ParkingFacility.syncIndexes(),
    ParkingSpace.syncIndexes(),
    Booking.syncIndexes(),
    ReservationBlock.syncIndexes(),
  ]);
  app = createApp();

  // 1. Register test driver
  const driverRes = await request(app).post('/api/auth/register').send({
    name: 'Test Driver',
    email: `driver_${Date.now()}@test.com`,
    password: 'password123',
    phone: '9876543210',
    roles: ['driver'],
  });
  driverToken = driverRes.body.data.token;

  // 2. Register test owner
  const ownerRes = await request(app).post('/api/auth/register').send({
    name: 'Test Owner',
    email: `owner_${Date.now()}@test.com`,
    password: 'password123',
    phone: '9876543211',
    roles: ['owner'],
  });
  ownerToken = ownerRes.body.data.token;

  // 3. Provision test admin directly (public /register blocks admin self-registration)
  const adminUser = await User.create({
    name: 'Test Admin',
    email: `admin_${Date.now()}@test.com`,
    password: 'password123',
    phone: '9876543212',
    roles: ['ADMIN'],
    activeRole: 'ADMIN',
    verificationStatus: 'verified',
  });
  adminToken = signToken({
    userId: adminUser._id.toString(),
    email: adminUser.email,
    roles: adminUser.roles,
    activeRole: adminUser.activeRole,
    tokenVersion: 0,
  });
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('1. Authentication & Security Suite', () => {
  it('registers user and issues JWT token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Auth User',
      email: `auth_user_${Date.now()}@test.com`,
      password: 'password123',
      phone: '9876543220',
      roles: ['driver'],
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBeDefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    const email = `dup_${Date.now()}@test.com`;
    await request(app).post('/api/auth/register').send({
      name: 'User 1',
      email,
      password: 'password123',
      phone: '9876543221',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'User 2',
      email,
      password: 'password123',
      phone: '9876543222',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('blocks unauthorized access to protected endpoints with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('blocks non-admin users from admin portal endpoints with 403', async () => {
    const res = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(res.status).toBe(403);
  });
});

describe('2. Parking Listings & Geospatial Search', () => {
  it('allows owner to create a parking facility with slots', async () => {
    const res = await request(app)
      .post('/api/parking/facilities')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Automated Test Driveway',
        type: 'residential',
        address: {
          street: '10th Main',
          area: 'Koramangala',
          city: 'Bengaluru',
          postalCode: '560034',
        },
        location: {
          coordinates: [77.6245, 12.9352],
        },
        spaces: [
          {
            spaceNumber: 'Slot-T1',
            zone: 'Driveway',
            hourlyRatePaise: 4000,
            dailyRatePaise: 28000,
            bufferMinutes: 30,
            isCovered: true,
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.facility).toBeDefined();
    testFacilityId = res.body.data.facility._id;
    testSpaceId = res.body.data.spaces[0]._id;
  });

  it('performs geospatial search and ranks results with explainability badges', async () => {
    const res = await request(app).get('/api/parking/search?area=koramangala&vehicleType=sedan');
    expect(res.status).toBe(200);
    expect(res.body.data.results).toBeInstanceOf(Array);
    expect(res.body.data.results.length).toBeGreaterThan(0);

    const first = res.body.data.results[0];
    expect(first.score).toBeGreaterThan(0);
    expect(first.recommendationBadges).toBeInstanceOf(Array);
    expect(first.distanceKm).toBeDefined();
  });
});

describe('3. Booking Engine, Atomic Holds & Concurrency Protection', () => {
  it('creates an atomic reservation hold with server pricing and 15% commission', async () => {
    const startTime = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000); // 2 hours

    const res = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        parkingSpaceId: testSpaceId,
        customVehicle: {
          registrationNumber: 'KA01CC9999',
          brand: 'Tata',
          model: 'Punch',
          vehicleType: 'sedan',
        },
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      });

    expect(res.status).toBe(201);
    expect(res.body.data.booking).toBeDefined();
    expect(res.body.data.booking.status).toBe('pending_payment');
    expect(res.body.data.lockedBlocksCount).toBeGreaterThan(0);

    // Verify 15% commission calculation
    const booking = res.body.data.booking;
    const base = booking.pricing.baseAmountPaise;
    const commission = booking.pricing.platformCommissionPaise;
    const ownerShare = booking.pricing.ownerEarningsPaise;

    expect(commission).toBe(Math.round(base * 0.15));
    expect(ownerShare).toBe(base - commission);
  });

  it('CRITICAL CONCURRENCY TEST: rejects simultaneous concurrent bookings for the exact same slot with 409', async () => {
    // Send two concurrent hold requests for the exact same physical parking space and time window
    const startTime = new Date(Date.now() + 10 * 60 * 60 * 1000);
    const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000);

    const payload = {
      parkingSpaceId: testSpaceId,
      customVehicle: {
        registrationNumber: 'KA02DD1111',
        brand: 'Honda',
        model: 'City',
        vehicleType: 'sedan',
      },
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
    };

    // Run both requests concurrently using Promise.all
    const [res1, res2] = await Promise.all([
      request(app).post('/api/bookings/hold').set('Authorization', `Bearer ${driverToken}`).send(payload),
      request(app).post('/api/bookings/hold').set('Authorization', `Bearer ${driverToken}`).send(payload),
    ]);

    const statuses = [res1.status, res2.status];
    expect(statuses).toContain(201); // Exactly one succeeds
    expect(statuses).toContain(409); // Exactly one is rejected by atomic compound block lock!
  });

  it('enforces buffer period between bookings', async () => {
    // The previous booking had a 30 min buffer. An adjacent booking starting within the buffer window must be rejected
    const startTime = new Date(Date.now() + 10 * 60 * 60 * 1000);
    const adjacentStart = new Date(startTime.getTime() + 2 * 60 * 60 * 1000 + 10 * 60 * 1000); // 10 mins into 30 min buffer
    const adjacentEnd = new Date(adjacentStart.getTime() + 1 * 60 * 60 * 1000);

    const res = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        parkingSpaceId: testSpaceId,
        customVehicle: {
          registrationNumber: 'KA04EE2222',
          brand: 'Hyundai',
          model: 'i20',
          vehicleType: 'sedan',
        },
        startTime: adjacentStart.toISOString(),
        endTime: adjacentEnd.toISOString(),
      });

    expect(res.status).toBe(409);
  });
});

describe('4. Payments, QR Access Pass & Security Guard Gate Verification', () => {
  let confirmedBookingId: string;
  let bookingCode: string;

  it('verifies payment and confirms booking atomically', async () => {
    const startTime = new Date(Date.now() + 20 * 60 * 60 * 1000);
    const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000);

    const holdRes = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        parkingSpaceId: testSpaceId,
        customVehicle: {
          registrationNumber: 'KA05FF3333',
          brand: 'Kia',
          model: 'Seltos',
          vehicleType: 'suv',
        },
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      });

    confirmedBookingId = holdRes.body.data.booking._id;
    bookingCode = holdRes.body.data.booking.bookingCode;

    // Verify payment
    const payRes = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/verify-payment`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        orderId: `order_test_${Date.now()}`,
        paymentId: `pay_test_${Date.now()}`,
        signature: 'DEMO_SIGNATURE_OK',
        method: 'demo_payment',
      });

    expect(payRes.status).toBe(200);
    expect(payRes.body.data.booking.status).toBe('confirmed');
    expect(payRes.body.data.booking.paymentStatus).toBe('paid');
    expect(payRes.body.data.booking.qrAccessPass.token).toBeDefined();
  });

  it('validates pass at gate scanner', async () => {
    const res = await request(app)
      .post('/api/guards/verify-pass')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        tokenOrCode: bookingCode,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.validation.booking).toBeDefined();
  });

  it('cancels booking and releases reservation lock blocks', async () => {
    const res = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/cancel`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        reason: 'Change of plans',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('cancelled');

    // Blocks must be released
    const blocksCount = await ReservationBlock.countDocuments({ bookingId: confirmedBookingId });
    expect(blocksCount).toBe(0);
  });

  it('allows driver to file and view a booking dispute', async () => {
    const disputeRes = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/dispute`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        reason: 'space_occupied',
        description: 'Another vehicle was parked in the assigned residential slot.',
      });

    expect(disputeRes.status).toBe(201);
    expect(disputeRes.body.data.dispute.status).toBe('open');

    const myDisputesRes = await request(app)
      .get('/api/bookings/disputes/my')
      .set('Authorization', `Bearer ${driverToken}`);

    expect(myDisputesRes.status).toBe(200);
    expect(myDisputesRes.body.data.disputes.length).toBeGreaterThanOrEqual(1);
  });

  it('supports forgot-password and reset-password workflow', async () => {
    const email = `reset_test_${Date.now()}@test.in`;
    await request(app).post('/api/auth/register').send({
      name: 'Reset User',
      email,
      password: 'oldpassword123',
      phone: '9876500001',
    });

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email });

    expect(forgotRes.status).toBe(200);
    const token = forgotRes.body.data.demoResetToken;
    expect(token).toBeDefined();

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'newpassword456' });

    expect(resetRes.status).toBe(200);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'newpassword456' });

    expect(loginRes.status).toBe(200);
  });
});
