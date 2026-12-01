# ParkShare – Smart Peer-to-Peer Parking Marketplace

> **Tagline:** *Your space. Their parking. Everyone wins.*

ParkShare is an Indian peer-to-peer (P2P) parking marketplace that enables individuals, residential housing societies, commercial complexes, and corporate campuses to monetize their unused parking capacity by renting it to nearby drivers.

---

## 1. Problem Statement & Urban Context

In Tier-1 Indian metropolitan cities such as Bengaluru, Mumbai, Delhi-NCR, Hyderabad, and Pune, parking congestion accounts for up to 30% of total inner-city traffic. Drivers waste an average of 15 to 25 minutes searching for street parking, leading to fuel burn, emissions, and road bottlenecks.

Concurrently:
- **Residential Parking Owners** leave for work at 9:00 AM and return at 7:00 PM. Their private driveways and gated apartment parking spots sit empty for 10 hours daily.
- **Corporate Tech Parks** hold thousands of secure, multi-level car parking spaces that are fully utilized during business hours (9 AM – 6 PM) but remain virtually deserted overnight (7 PM – 8 AM).
- **Urban Drivers** demand reserved, secure, covered parking near tech hubs, hospitals, transit terminals, and commercial districts.

ParkShare solves this structural demand-supply mismatch through real-time geospatial discovery, database-enforced atomic concurrency locking, transparent rule-based dynamic pricing, and tamper-proof digital QR gate access.

---

## 2. Business Model

- **Transaction Commission:** ParkShare deducts a configurable 15% platform service fee on every completed reservation to support server infrastructure, payment gateways, and security guard gate validation tools.
- **Owner Earnings:** Parking space owners retain 85% of gross booking revenues, credited in real time to their internal ledger and withdrawable directly via UPI or IMPS.
- **Pricing Example:**
  - 4-Hour Parking Session: ₹240
  - Platform Commission (15%): ₹36
  - Space Owner Net Payout (85%): ₹204
  - Stored internally as integer paise (`24000` paise = `3600` commission + `20400` owner share).

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Framer Motion |
| **Mapping & GIS** | Leaflet, React-Leaflet, OpenStreetMap |
| **Charts & Analytics**| Recharts (Occupancy, Revenue trends, Inventory distribution) |
| **Backend API** | Node.js, Express.js (Modular Controllers, Routes, Middleware, Services) |
| **Database** | MongoDB 7.0 with Mongoose ODM (2dsphere geospatial & compound unique indexes) |
| **Authentication** | JWT stored in secure HTTP-only cookies + Bearer token support, bcrypt password hashing |
| **Concurrency Lock** | 15-minute slot reservation blocks with unique compound index `{ parkingSpaceId: 1, timeBlock: 1 }` |
| **Payments** | Razorpay test-mode integration + fallback developer demo payment provider |
| **Gate Access & QR** | Cryptographic opaque tokens, QRCode generator, Guard validation app |
| **Validation** | Zod schema validation middleware |
| **Testing** | Vitest, Supertest (12 integration test suites including race condition stress test) |
| **PWA** | Vite-Plugin-PWA, Service Worker, Manifest, Installable Mobile App |

---

## 4. System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (PWA / Mobile / Desktop)"]
        D["Driver Discovery & Booking"]
        O["Owner Monetization Dashboard"]
        C["Corporate Operations Portal"]
        G["Guard Gate Scanner"]
        A["Admin Platform Portal"]
    end

    subgraph Gateway ["Express API Gateway (Port 5000)"]
        H["Helmet & CORS Security"]
        RL["Rate Limiter (300 req/min)"]
        AUTH["JWT Cookie & RBAC Middleware"]
        VAL["Zod Request Validator"]
    end

    subgraph Engine ["Core Backend Engines"]
        SE["Geospatial & 5-Factor Ranking Engine"]
        BE["15-Min Atomic Slot Reservation Engine"]
        PE["Payment & 15% Ledger Engine"]
        QE["QR Access & Gate Verification"]
        BG["60s Background Expiration Worker"]
    end

    subgraph DataLayer ["Data Persistence (MongoDB)"]
        M1[("Users & Vehicles")]
        M2[("Facilities & 2dsphere GeoJSON")]
        M3[("ParkingSpaces & Schedules")]
        M4[("ReservationBlocks (Unique Index Lock)")]
        M5[("Bookings & Payments")]
        M6[("EarningsLedger & Payouts")]
        M7[("AccessLogs & AuditLogs")]
    end

    ClientLayer --> Gateway
    Gateway --> Engine
    Engine --> DataLayer
```

---

## 5. Database Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ VEHICLE : owns
    USER ||--o{ PARKING_FACILITY : manages
    USER ||--o{ BOOKING : books
    USER ||--o{ EARNINGS_LEDGER : credits
    USER ||--o{ PAYOUT : withdraws
    PARKING_FACILITY ||--o{ PARKING_SPACE : contains
    PARKING_SPACE ||--o{ AVAILABILITY_SCHEDULE : configures
    PARKING_SPACE ||--o{ RESERVATION_BLOCK : locks
    PARKING_SPACE ||--o{ BOOKING : reserves
    BOOKING ||--o| PAYMENT : transactions
    BOOKING ||--o| REVIEW : evaluates
    BOOKING ||--o{ ACCESS_LOG : audits
```

---

## 6. Smart Booking Concurrency Engine & State Machine

### Anti-Double-Booking Concurrency Strategy
Traditional applications perform a two-step query:
1. `SELECT * FROM bookings WHERE time overlaps`
2. `INSERT INTO bookings ...`

Under high-concurrency conditions (e.g. two drivers clicking "Pay" within 20 milliseconds), both requests see 0 existing bookings, resulting in catastrophic double booking.

**ParkShare Solution:**
- Time is quantized into normalized 15-minute UTC intervals (`generate15MinBlocks`).
- For every reservation hold, `ReservationBlock` records are generated for `[startTime, endTime + bufferMinutes]`.
- The MongoDB collection enforces a **Unique Compound Index**:
  ```typescript
  reservationBlockSchema.index({ parkingSpaceId: 1, timeBlock: 1 }, { unique: true });
  ```
- Reservation blocks are inserted atomically (`insertMany`). If another concurrent request attempts to reserve even a single overlapping 15-minute block, MongoDB instantly rejects with `E11000 duplicate key error`, guaranteeing zero double booking at the database engine level.
- Unpaid holds automatically expire in 10 minutes via background cleanup workers.

### Booking State Machine
```mermaid
stateDiagram-v2
    [*] --> pending_payment : createReservationHold()
    pending_payment --> expired : holdExpiresAt (10 mins)
    pending_payment --> confirmed : verifyPayment()
    confirmed --> checked_in : Guard scanOrVerifyPass()
    confirmed --> cancelled : Driver/Owner cancel
    checked_in --> completed : Guard checkOutVehicle()
    checked_in --> overstayed : Time > EndTime
    overstayed --> completed : Late exit recorded
```

---

## 7. 5-Factor Explainable Recommendation Algorithm

Rather than black-box AI models, ParkShare implements an explainable scoring formula:

$$\text{Score} = (0.35 \times \text{Distance}) + (0.25 \times \text{Price}) + (0.15 \times \text{Rating}) + (0.15 \times \text{Availability}) + (0.10 \times \text{Amenities})$$

1. **Distance (35%):** Normalized distance relative to search radius ($1 - \frac{\text{dist}}{\text{maxRadius}}$).
2. **Price Affordability (25%):** Normalized fare relative to price range in the corridor ($1 - \frac{\text{price} - \text{min}}{\text{max} - \text{min}}$).
3. **User Rating (15%):** Historical driver ratings normalized ($R / 5.0$).
4. **Availability Compatibility (15%):** Match against buffer times and 24/7 operating hours.
5. **Amenities & Security (10%):** CCTV, security guard, EV fast charging, covered parking.

### Explainable Badges Generated
- `Closest available parking` (Distance $\le 1.0\text{ km}$)
- `Best value for your duration` (Lowest 30% price tier)
- `Covered parking with 24/7 security` (CCTV + Guard + Roof)
- `Recommended for daily commuters` (Corporate/Daily package discount)
- `EV charging available` (EV fast charger on site)

---

## 8. Role-Based Access Control (RBAC) & Permission Matrix

ParkShare enforces a **deny-by-default** centralized RBAC model (`backend/src/config/rbac.ts` & `frontend/src/config/rbac.ts`) evaluated on every backend API request and mirrored across frontend route guards (`ProtectedRoute`, `RoleRoute`, `PermissionGuard`, `RoleBasedLayout`).

### Supported Roles & Dashboards

| Role | Dashboard Route | Registration / Provisioning |
| :--- | :--- | :--- |
| `DRIVER` | `/driver/dashboard` | Public registration (`/register`) |
| `PARKING_OWNER` | `/owner/dashboard` | Public registration (`/register`) |
| `CORPORATE_MANAGER` | `/corporate/dashboard` | Organization onboarding (`POST /api/corporate/onboarding`) + Admin approval |
| `SECURITY_GUARD` | `/security/dashboard` | Invited / assigned by authorized Corporate Manager or Admin |
| `ADMIN` | `/admin/dashboard` | Secure CLI bootstrap (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) or Admin promotion |

### Granular Role-Permission Matrix

| Permission | `DRIVER` | `PARKING_OWNER` | `CORPORATE_MANAGER` | `SECURITY_GUARD` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `parking:search`, `parking:view_details` | ✅ | — | — | — | ✅ |
| `booking:create`, `booking:read_own`, `booking:cancel_own` | ✅ | — | — | — | ✅ |
| `vehicle:manage_own`, `payment:read_own`, `favorite:manage_own`, `review:create_own` | ✅ | — | — | — | ✅ |
| `listing:create`, `listing:update_own`, `listing:delete_own`, `availability:manage_own`, `pricing:manage_own` | — | ✅ | — | — | ✅ |
| `earnings:read_own`, `payout:request_own`, `analytics:owner`, `booking:read_owned_listings` | — | ✅ | — | — | ✅ |
| `facility:manage_assigned`, `zone:manage_assigned`, `slot:manage_assigned`, `availability:bulk_manage_assigned` | — | — | ✅ (Org Scoped) | — | ✅ |
| `allocation:manage_assigned`, `guard:manage_assigned`, `revenue:read_assigned_org`, `report:export_assigned` | — | — | ✅ (Org Scoped) | — | ✅ |
| `facility:read_assigned`, `access:verify_assigned`, `vehicle:checkin_assigned`, `vehicle:checkout_assigned` | — | — | — | ✅ (Assigned Only) | ✅ |
| `occupancy:read_assigned`, `access_log:read_assigned` | — | — | ✅ (Org Scoped) | ✅ (Assigned Only) | ✅ |
| `incident:report_assigned` | — | — | — | ✅ (Assigned Only) | ✅ |
| `listing:approve`, `users:manage`, `roles:manage`, `corporate:approve`, `refund:manage_all` | — | — | — | — | ✅ |
| `analytics:platform`, `audit:read`, `settings:manage`, `commission:manage`, `dispute:manage_all` | — | — | — | — | ✅ |
| `notifications:read_own`, `profile:manage_own` | ✅ | ✅ | ✅ | ✅ | ✅ |

### Authentication, Authorization & Role-Switching Workflows

1. **Authentication Flow:**
   - `POST /api/auth/login` validates credentials via `bcrypt`, verifies `accountStatus === 'active'`, issues an HTTP-only JWT cookie containing `{ userId, email, roles, activeRole, tokenVersion }`, and returns server-computed `effectivePermissions` and `dashboardRoute`.
   - On page refresh, `AuthProvider` calls `GET /api/auth/me` while rendering a verification spinner—never trusting `localStorage`, query parameters, or client-editable state.
2. **Backend Middleware Stack:**
   - `authenticateUser`: Validates JWT signature/expiry, loads fresh `User` from MongoDB, rejects suspended/deactivated accounts (`403`), rejects stale `tokenVersion` sessions (`401`), and rejects revoked active roles (`403`).
   - `authorizeRoles(...roles)`: Verifies `req.user.activeRole` is in the allowed role list and present in `req.user.roles`.
   - `requirePermission(...permissions)`: Evaluates `effectivePermissions` (`ROLE_PERMISSIONS[activeRole] ∪ grant \ revoke`) deny-by-default.
   - `verifyResourceOwnership` / `verifyOrganizationAccess` / `verifyFacilityAccess`: Independently enforces ownership, corporate organization isolation, and security guard facility assignments to prevent IDOR.
3. **Multi-Role Switching Flow (`RoleSwitcher`):**
   - Users authorized for multiple roles (e.g. `DRIVER` + `PARKING_OWNER`) select a role in `RoleSwitcher`, calling `POST /api/auth/switch-role`.
   - The backend verifies the target role is present in `user.roles` (rejecting unauthorized self-escalation to `ADMIN`, `CORPORATE_MANAGER`, or `SECURITY_GUARD` with `403` and an `AuditLog` entry), updates `user.activeRole`, re-issues the HTTP-only JWT, and returns the new `effectivePermissions` and `dashboardRoute`.
   - The frontend clears cached role-specific state, updates navigation/sidebar links immediately, and redirects to the target dashboard.

---

## 9. Database Setup & Development-Only Seed Accounts

- **Clean Real-World Database Setup (No Demo Users):**
  ```bash
  npm run db:reset --workspace=backend
  ```
- **Optional Admin Bootstrap:**
  ```bash
  ADMIN_EMAIL="admin@company.com" ADMIN_PASSWORD="strong_password" npm run db:init --workspace=backend
  ```
- **Safe Schema Migration (Preserves Existing Accounts):**
  ```bash
  npm run db:migrate --workspace=backend
  ```
- **Development-Only Seed Data (`NODE_ENV !== 'production'`):**
  ```bash
  npm run seed --workspace=backend
  ```
  *(Note: Development-only seeded credentials use `password123` for local testing across `driver@parkshare.in`, `owner.residential@parkshare.in`, `corporate.manager@parkshare.in`, `guard.whitefield@parkshare.in`, and `admin@parkshare.in`. Refuses to run when `NODE_ENV=production`.)*

---

## 10. Local Setup & Quickstart

### Prerequisites
- Node.js v18+ (tested on Node v20/v24)
- MongoDB v6+ (running locally on `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

### Installation
```bash
# Clone the repository
git clone https://github.com/shashank/ParkShare.git
cd ParkShare

# Install dependencies for root, backend, and frontend
npm install

# Seed the database with 22+ realistic Bengaluru parking listings
npm run seed

# Run automated integration test suite (including concurrency race condition test)
npm run test

# Start both backend (port 5000) and frontend (port 5173) concurrently
npm run dev
```

### Endpoints
- **Frontend PWA:** http://localhost:5173
- **Backend API:** http://localhost:5000/api
- **Health Check:** http://localhost:5000/api/health
- **Swagger Documentation:** http://localhost:5000/api-docs
- **Postman Collection Export:** http://localhost:5000/api/postman-collection

---

## 11. Environment Variables

Create `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/parkshare
JWT_SECRET=super_secret_parkshare_jwt_key_32chars_minimum!
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
RAZORPAY_KEY_ID=rzp_test_demoKeyParkShare123
RAZORPAY_KEY_SECRET=rzp_test_secret_demoParkShare456
RAZORPAY_WEBHOOK_SECRET=demo_webhook_secret_789
PLATFORM_COMMISSION_PERCENT=15
```

---

## 12. Automated Testing

Run the test suite with:
```bash
npm run test --workspace=backend
```

Tests verify:
- Registration and HTTP-only cookie JWT auth
- Role-based authorization enforcement
- Geospatial parking search & 5-factor scoring
- **Simultaneous concurrent booking requests for the exact same slot** (one gets HTTP 201, the other gets HTTP 409 conflict)
- Buffer period enforcement between adjacent bookings
- Payment verification and 15% commission ledger allocation
- Cryptographic QR pass generation & guard check-in/out
- Cancellation workflow and reservation lock release
