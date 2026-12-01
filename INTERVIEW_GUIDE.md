# ParkShare – Full-Stack Technical Interview Guide

This guide is designed for presenting ParkShare during a full-stack software engineer, technical architect, or product engineering interview at a mobility or technology company.

---

## 1. The 60-Second Elevator Pitch

> *"ParkShare is an Indian peer-to-peer parking marketplace that unlocks unused private driveways and corporate parking lots by connecting them with nearby urban drivers in congested cities like Bengaluru. In metropolitan tech corridors, up to 30% of traffic is caused by drivers hunting for parking, while residential driveways sit empty while owners are at work, and corporate office lots sit vacant overnight.
> 
> As full-stack architect, I built ParkShare using React, Node.js, Express, and MongoDB. The core technical highlight is our database-enforced 15-minute slot reservation engine that eliminates double bookings under high-concurrency race conditions using compound unique indexes. The platform integrates Razorpay payments with integer paise calculations, rule-based 5-factor explainable recommendation rankings, and cryptographically secure QR passes for security guards at the gate."*

---

## 2. Technical Architecture & Key Modules

1. **Frontend PWA:** React 18, TypeScript, Tailwind CSS, Leaflet maps, and Recharts. Built as an installable Progressive Web App with service worker caching.
2. **API Gateway & Middleware:** Express.js with Helmet, strict CORS, rate-limiting, and Zod schema validation.
3. **Session & RBAC:** JWT authentication transmitted via secure, HTTP-only cookies, supporting 5 roles: Driver, Space Owner, Corporate Manager, Security Guard, and Administrator. Users can act as both drivers and owners.
4. **Concurrency Booking Engine:** Quantizes time into 15-minute UTC intervals. Compound unique index `{ parkingSpaceId: 1, timeBlock: 1 }` prevents concurrent double booking atomically.
5. **Payment & Ledger:** Razorpay test-mode with fallback demo provider, webhook verification, idempotent processing, and integer paise accounting (15% platform commission, 85% owner ledger).
6. **QR Gate Access:** Generates signed opaque tokens. Guards scan passes using the mobile-first guard app to record entry, exit, and overstays.

---

## 3. Top 30 Technical Interview Questions & Answers

### Concurrency & Booking Engine

#### Q1: How do you prevent double booking when two users attempt to reserve the same slot at the exact same millisecond?
**Answer:** A common anti-pattern is checking `find({ startTime, endTime })` followed by `create()`, which suffers from time-of-check to time-of-use (TOCTOU) race conditions. In ParkShare, time is quantized into 15-minute UTC intervals. Each physical parking space has individual `ReservationBlock` records with a database-enforced unique compound index:
```typescript
reservationBlockSchema.index({ parkingSpaceId: 1, timeBlock: 1 }, { unique: true });
```
When a user requests a hold, all 15-minute blocks spanning the duration plus buffer are inserted atomically using `insertMany`. If a concurrent request attempts to reserve even a single overlapping block, MongoDB immediately throws an `E11000 duplicate key error`, rejecting the second request with HTTP 409 Conflict.

#### Q2: Why did you choose 15-minute time blocks instead of storing arbitrary start and end times?
**Answer:** Fixed 15-minute quantization provides three major advantages:
1. **Deterministic Indexing:** Enables database-level uniqueness constraints across discrete units of time, eliminating lock table overhead.
2. **Half-Open Intervals:** An adjacent booking ending at 11:00 AM and a new booking starting at 11:00 AM do not overlap, as block `[10:45, 11:00)` does not intersect with `[11:00, 11:15)`.
3. **Buffer Management:** Configurable buffer blocks (e.g. 30 minutes) are represented simply by reserving two additional adjacent 15-minute blocks.

#### Q3: What happens if a user starts checkout but never completes payment?
**Answer:** When a reservation hold is created, the booking is given status `pending_payment` with `holdExpiresAt = now + 10 minutes`. A scheduled background worker runs every 60 seconds executing `cleanupExpiredHolds()`, which atomically transitions timed-out bookings to `expired` and deletes unconfirmed `ReservationBlock` records, immediately freeing the slot for other drivers.

#### Q4: How does ParkShare handle bookings that cross midnight?
**Answer:** All timestamps are stored and evaluated strictly in UTC. A booking from 10:00 PM to 2:00 AM spanning across midnight represents a continuous linear sequence of UTC timestamps. When querying or displaying to users in India, the application converts UTC to `Asia/Kolkata` (IST, UTC+5:30).

#### Q5: How do you enforce buffer periods before an owner returns home?
**Answer:** Space owners configure a mandatory `bufferMinutes` (e.g., 30 or 45 mins). If an owner leaves for work from 9:30 AM to 6:30 PM, the platform generates required reservation locks extending up to `endTime + bufferMinutes`. This guarantees drivers must vacate the driveway with sufficient time before the owner returns.

---

### Database & System Design

#### Q6: Why did you choose MongoDB over PostgreSQL for ParkShare?
**Answer:** 
1. **Native Geospatial Indexing:** MongoDB's `2dsphere` index allows native `$near` and `$geoNear` spherical geospatial queries with Haversine distance calculations on GeoJSON Point objects.
2. **Flexible Facility Structures:** Facilities vary from single residential driveways to multi-level corporate zones with varying slot amenities, operating hours, and document verification structures.
3. **Compound Unique Indexes:** MongoDB compound indexes effectively solved our reservation block concurrency challenge with zero external locking infrastructure (such as Redis Redlock).

#### Q7: Why store monetary amounts in integer paise rather than floating-point rupees?
**Answer:** IEEE 754 floating-point numbers cannot accurately represent decimal fractions (e.g., `0.1 + 0.2 === 0.30000000000000004`). In financial systems, rounding errors accumulate across transactions and commission splits. Storing values in integer paise (e.g., ₹240.00 as `24000`) guarantees exact arithmetic operations.

#### Q8: How is the database indexed for high performance?
**Answer:**
- `ParkingFacility.location`: `2dsphere` index for low-latency geospatial proximity searches.
- `ReservationBlock`: `{ parkingSpaceId: 1, timeBlock: 1 }` unique index for concurrency.
- `User.email`: Unique lowercase index for authentication lookups.
- `Booking`: Compound indexes on `{ driverId: 1, createdAt: -1 }` and `{ ownerId: 1, createdAt: -1 }` for fast dashboard query pagination.

#### Q9: How does the system handle soft deletes vs hard deletes for parking listings?
**Answer:** Active listings utilize an `isActive: boolean` flag and a `verificationStatus` enum (`draft`, `pending`, `approved`, `rejected`, `suspended`). When an owner pauses a listing, `isActive` is set to `false`, immediately filtering it from search queries while preserving historical booking and accounting foreign key relationships.

#### Q10: How do you design for auditability in financial payouts?
**Answer:** ParkShare uses an immutable ledger model (`EarningsLedger`). Every completed booking generates a credit ledger record. Payouts do not directly edit booking balances; instead, a `Payout` document is created with a unique reference ID, and associated ledger entries are transitioned from `available` to `paid_out` with a foreign key reference to the payout.

---

### Security & Authentication

#### Q11: Why use secure HTTP-only cookies for JWT storage rather than localStorage?
**Answer:** Tokens stored in `localStorage` are vulnerable to Cross-Site Scripting (XSS) attacks; any malicious third-party script can access `localStorage.getItem('token')`. HTTP-only cookies cannot be read by client-side JavaScript (`document.cookie`), mitigating XSS token theft. In production, cookies are marked `Secure` (HTTPS only) with `SameSite=Strict` or `Lax` to protect against CSRF.

#### Q12: How do you prevent sensitive user information from leaking into the QR entry pass?
**Answer:** The QR code does not embed user emails, phone numbers, or credit card details. Instead, it embeds a cryptographically generated 256-bit opaque token (`crypto.randomBytes(32).toString('hex')`) and the booking code. When scanned by a security guard, the backend resolves the token to authorize the vehicle without exposing personal data.

#### Q13: How is Role-Based Access Control (RBAC) enforced?
**Answer:** RBAC is enforced on the server via the `requireRole('role1', 'role2')` middleware. Even if a user alters client-side state, any request to `/api/admin/*` or `/api/corporate/*` validates the authenticated user's `roles` array in the database before proceeding, returning HTTP 403 Forbidden on violation.

#### Q14: How are Razorpay webhooks secured against spoofing?
**Answer:** Every incoming webhook payload is validated against the `x-razorpay-signature` HTTP header by computing an HMAC-SHA256 hash using the secret webhook key (`crypto.createHmac('sha256', secret).update(body).digest('hex')`). If the computed signature does not match, the request is rejected with HTTP 400.

#### Q15: How do you prevent NoSQL injection in Express and MongoDB?
**Answer:** All incoming request payloads are strictly parsed and validated using Zod schemas (`validateRequest(schema)`). Schema definitions enforce string primitives and regex patterns, rejecting unexpected objects (such as `{"$gt": ""}`) before they reach Mongoose queries.

---

### Search, GIS & Recommendation Algorithm

#### Q16: Explain how the 5-factor parking recommendation engine works.
**Answer:** The algorithm normalizes 5 distinct signals on a 0–100 scale:
1. **Distance Proximity (35%):** Linear decay based on Haversine distance from target coordinates.
2. **Price Affordability (25%):** Normalized inversely relative to the price spread in the corridor.
3. **User Rating (15%):** Historical driver star ratings normalized ($R / 5.0$).
4. **Availability Compatibility (15%):** Penalizes tight buffer windows; rewards 24/7 facilities.
5. **Amenities & Security (10%):** Weighted points for CCTV, guards, EV chargers, and covered roofs.

Each factor is multiplied by its weight and summed to produce an explainable score (e.g., `94/100`), accompanied by human-readable badges like `"Closest available parking"` or `"Best value for your duration"`.

#### Q17: How does geospatial distance calculation work with Leaflet and MongoDB?
**Answer:** MongoDB stores facility coordinates as GeoJSON Points `[longitude, latitude]`. Proximity queries utilize MongoDB's `$near` operator or client-side Haversine mathematical calculation:
$$d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$
where $R = 6371\text{ km}$. Leaflet renders custom SVG price marker pins at these coordinates.

#### Q18: What is the rule-based Smart Pricing algorithm?
**Answer:** The smart pricing feature queries median hourly rates of nearby facilities in the same locality (e.g. Koramangala). It applies rule-based multipliers:
- Tech corridor commercial hub: +20%
- Gated security guard & CCTV: +10%
- Covered parking protection: +10%
- EV charging equipped: +25%
The suggested rate is presented with clear explanations, requiring the owner's explicit acceptance before updating.

---

### Corporate & Security Guard Operations

#### Q19: How does the corporate nighttime parking feature work?
**Answer:** Corporate facilities have dedicated zones. The facility manager configures `corporateAllocation.nighttimePublicRelease = true` with hours (e.g. 19:00 to 08:00). During search, the backend matches queries where the driver's arrival and departure fall within this nighttime window, ensuring office employee spaces are never disrupted during business hours.

#### Q20: How does the security guard check-in/out workflow operate?
**Answer:**
1. **Validation:** Guard enters the booking code or scans the driver's QR code.
2. **Verification:** Backend verifies the pass is for that specific facility, checks that the current time is within 30 minutes of start time, and verifies the vehicle registration number.
3. **Check-In:** Guard clicks "Confirm Check-In", updating status to `checked_in` and recording an `AccessLog`.
4. **Check-Out & Overstay:** At exit, guard scans again. If `now > endTime`, the backend flags an overstay, calculates extra minutes, and records the incident in audit logs.

#### Q21: What happens if a driver overstays their booked time?
**Answer:** When the guard checks out a vehicle past its scheduled `endTime`, the system calculates `overstayMinutes` and records `result: 'overstay_detected'` in `AccessLog`. In-app notifications are dispatched to both the driver and space owner, and the dispute module enables platform arbitration for overstay surcharges.

---

### Frontend, PWA & Testing

#### Q22: What makes ParkShare an installable Progressive Web App (PWA)?
**Answer:** Using `vite-plugin-pwa`, ParkShare includes a Web App Manifest (`manifest.webmanifest`) defining name, standalone display mode, orientation, brand colors (`#059669`), and icon assets. A background Service Worker generated by Workbox precaches static bundles, allowing instant load times on mobile devices and displaying an offline fallback interface.

#### Q23: How did you test the concurrent booking race condition?
**Answer:** In `tests/api.test.ts`, we wrote an automated integration test that generates two concurrent HTTP POST requests to `/api/bookings/hold` for the exact same parking slot and time interval using `Promise.all([req1, req2])`. We assert that the status codes array contains exactly one `201 Created` and one `409 Conflict`.

#### Q24: How does the in-app notification center work without requiring third-party SMS/Email?
**Answer:** We implemented a persistent `Notification` collection in MongoDB. System events (booking confirmed, vehicle checked in, listing approved) insert notification documents. The frontend `AuthContext` polls `/api/notifications` every 30 seconds (and upon active turns), displaying an unread badge on the navbar bell and supporting one-click "Mark all as read".

---

### Scalability, Challenges & Trade-offs

#### Q25: How would you scale this architecture to 1 million daily bookings?
**Answer:**
1. **Database Sharding:** Shard the `ReservationBlock` and `Booking` collections by city or geographical corridor (e.g., `city_bengaluru`, `city_mumbai`).
2. **Redis In-Memory Slot Locking:** For sub-millisecond reservation holds, use Redis distributed locks (`Redlock`) with automated TTL keys for the 10-minute hold window before committing to MongoDB.
3. **Read Replicas:** Route read-heavy geospatial discovery searches to MongoDB secondary read replicas.
4. **Message Queues:** Offload notification dispatch and PDF receipt generation to RabbitMQ/Kafka or BullMQ workers.

#### Q26: What was the biggest technical challenge during development?
**Answer:** Balancing the strict atomic uniqueness constraint on the reservation blocks while supporting half-open intervals and owner buffer periods. Quantizing time into 15-minute discrete UTC intervals solved both simultaneously: adjacent bookings sharing a boundary (e.g. 11:00 AM) do not conflict, while adding buffer blocks automatically extends the reserved interval.

#### Q27: What trade-offs were made in this implementation?
**Answer:**
- **Quantization Granularity:** We chose 15-minute blocks. 1-minute blocks would provide minute-level granularity but increase the number of inserted documents by 15x. 15-minute blocks represent the optimal trade-off between indexing efficiency and real-world parking behavior.
- **Polling vs WebSockets for Notifications:** We utilized lightweight 30-second polling for in-app notifications to minimize persistent socket connection overhead during the MVP phase.

#### Q28: How do you handle refunds when a driver cancels?
**Answer:** If the booking is in `confirmed` status (paid), cancelling updates status to `cancelled`, calculates a 100% refund in paise, marks `paymentStatus: 'refunded'`, and writes a negative reversal entry in `EarningsLedger` (`-grossAmountPaise`, `-commissionAmountPaise`). All reservation blocks are immediately deleted so the slot returns to public availability.

#### Q29: How do you verify property ownership without collecting sensitive Aadhaar numbers?
**Answer:** In compliance with Indian data privacy best practices (DPDP Act), we avoid collecting Aadhaar numbers. Instead, residential owners provide property tax assessment receipts, electricity utility bills, or housing society NOC letters for address match verification.

#### Q30: How would you pitch ParkShare to potential commercial partners?
**Answer:** *"For residential societies and independent house owners, ParkShare transforms a depreciating passive asset into ₹15,000–₹35,000 of monthly income with zero personal hassle and guaranteed return buffers. For corporate tech parks, we turn empty nighttime parking garages into institutional revenue streams while solving municipal mobility crises."*
