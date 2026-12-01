export const ROLES = {
  DRIVER: 'DRIVER',
  PARKING_OWNER: 'PARKING_OWNER',
  CORPORATE_MANAGER: 'CORPORATE_MANAGER',
  SECURITY_GUARD: 'SECURITY_GUARD',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: UserRole[] = [
  ROLES.DRIVER,
  ROLES.PARKING_OWNER,
  ROLES.CORPORATE_MANAGER,
  ROLES.SECURITY_GUARD,
  ROLES.ADMIN,
];

export const PUBLIC_REGISTRATION_ROLES: UserRole[] = [
  ROLES.DRIVER,
  ROLES.PARKING_OWNER,
];

export const SELF_SWITCHABLE_ROLES: UserRole[] = [
  ROLES.DRIVER,
  ROLES.PARKING_OWNER,
];

export const PERMISSIONS = {
  // Common authenticated permissions
  NOTIFICATIONS_READ_OWN: 'notifications:read_own',
  PROFILE_MANAGE_OWN: 'profile:manage_own',

  // Driver permissions
  PARKING_SEARCH: 'parking:search',
  PARKING_VIEW_DETAILS: 'parking:view_details',
  BOOKING_CREATE: 'booking:create',
  BOOKING_READ_OWN: 'booking:read_own',
  BOOKING_CANCEL_OWN: 'booking:cancel_own',
  VEHICLE_MANAGE_OWN: 'vehicle:manage_own',
  PAYMENT_READ_OWN: 'payment:read_own',
  FAVORITE_MANAGE_OWN: 'favorite:manage_own',
  REVIEW_CREATE_OWN: 'review:create_own',
  DISPUTE_CREATE_OWN: 'dispute:create_own',
  CORPORATE_ONBOARDING_REQUEST: 'corporate:onboarding_request',

  // Parking owner permissions
  LISTING_CREATE: 'listing:create',
  LISTING_READ_OWN: 'listing:read_own',
  LISTING_UPDATE_OWN: 'listing:update_own',
  LISTING_DELETE_OWN: 'listing:delete_own',
  AVAILABILITY_MANAGE_OWN: 'availability:manage_own',
  PRICING_MANAGE_OWN: 'pricing:manage_own',
  BOOKING_READ_OWNED_LISTINGS: 'booking:read_owned_listings',
  EARNINGS_READ_OWN: 'earnings:read_own',
  PAYOUT_REQUEST_OWN: 'payout:request_own',
  ANALYTICS_OWNER: 'analytics:owner',

  // Corporate manager permissions
  FACILITY_MANAGE_ASSIGNED: 'facility:manage_assigned',
  ZONE_MANAGE_ASSIGNED: 'zone:manage_assigned',
  SLOT_MANAGE_ASSIGNED: 'slot:manage_assigned',
  AVAILABILITY_BULK_MANAGE_ASSIGNED: 'availability:bulk_manage_assigned',
  ALLOCATION_MANAGE_ASSIGNED: 'allocation:manage_assigned',
  GUARD_MANAGE_ASSIGNED: 'guard:manage_assigned',
  BOOKING_READ_ASSIGNED_FACILITY: 'booking:read_assigned_facility',
  OCCUPANCY_READ_ASSIGNED: 'occupancy:read_assigned',
  ACCESS_LOG_READ_ASSIGNED: 'access_log:read_assigned',
  REVENUE_READ_ASSIGNED_ORG: 'revenue:read_assigned_org',
  ANALYTICS_CORPORATE: 'analytics:corporate',
  REPORT_EXPORT_ASSIGNED: 'report:export_assigned',

  // Security guard permissions
  FACILITY_READ_ASSIGNED: 'facility:read_assigned',
  ACCESS_VERIFY_ASSIGNED: 'access:verify_assigned',
  VEHICLE_CHECKIN_ASSIGNED: 'vehicle:checkin_assigned',
  VEHICLE_CHECKOUT_ASSIGNED: 'vehicle:checkout_assigned',
  INCIDENT_REPORT_ASSIGNED: 'incident:report_assigned',

  // Admin permissions
  PLATFORM_OVERVIEW: 'platform:overview',
  USERS_MANAGE: 'users:manage',
  ROLES_MANAGE: 'roles:manage',
  LISTING_APPROVE: 'listing:approve',
  LISTING_MANAGE_ALL: 'listing:manage_all',
  FACILITY_MANAGE_ALL: 'facility:manage_all',
  CORPORATE_APPROVE: 'corporate:approve',
  VERIFICATION_MANAGE: 'verification:manage',
  BOOKING_READ_ALL: 'booking:read_all',
  PAYMENT_MANAGE_ALL: 'payment:manage_all',
  REFUND_MANAGE_ALL: 'refund:manage_all',
  COMMISSION_MANAGE: 'commission:manage',
  DISPUTE_MANAGE_ALL: 'dispute:manage_all',
  ANALYTICS_PLATFORM: 'analytics:platform',
  AUDIT_READ: 'audit:read',
  SETTINGS_MANAGE: 'settings:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [ROLES.DRIVER]: [
    PERMISSIONS.NOTIFICATIONS_READ_OWN,
    PERMISSIONS.PROFILE_MANAGE_OWN,
    PERMISSIONS.PARKING_SEARCH,
    PERMISSIONS.PARKING_VIEW_DETAILS,
    PERMISSIONS.BOOKING_CREATE,
    PERMISSIONS.BOOKING_READ_OWN,
    PERMISSIONS.BOOKING_CANCEL_OWN,
    PERMISSIONS.VEHICLE_MANAGE_OWN,
    PERMISSIONS.PAYMENT_READ_OWN,
    PERMISSIONS.FAVORITE_MANAGE_OWN,
    PERMISSIONS.REVIEW_CREATE_OWN,
    PERMISSIONS.DISPUTE_CREATE_OWN,
    PERMISSIONS.CORPORATE_ONBOARDING_REQUEST,
  ],
  [ROLES.PARKING_OWNER]: [
    PERMISSIONS.NOTIFICATIONS_READ_OWN,
    PERMISSIONS.PROFILE_MANAGE_OWN,
    PERMISSIONS.LISTING_CREATE,
    PERMISSIONS.LISTING_READ_OWN,
    PERMISSIONS.LISTING_UPDATE_OWN,
    PERMISSIONS.LISTING_DELETE_OWN,
    PERMISSIONS.AVAILABILITY_MANAGE_OWN,
    PERMISSIONS.PRICING_MANAGE_OWN,
    PERMISSIONS.BOOKING_READ_OWNED_LISTINGS,
    PERMISSIONS.EARNINGS_READ_OWN,
    PERMISSIONS.PAYOUT_REQUEST_OWN,
    PERMISSIONS.ANALYTICS_OWNER,
    PERMISSIONS.DISPUTE_CREATE_OWN,
    PERMISSIONS.CORPORATE_ONBOARDING_REQUEST,
  ],
  [ROLES.CORPORATE_MANAGER]: [
    PERMISSIONS.NOTIFICATIONS_READ_OWN,
    PERMISSIONS.PROFILE_MANAGE_OWN,
    PERMISSIONS.FACILITY_MANAGE_ASSIGNED,
    PERMISSIONS.ZONE_MANAGE_ASSIGNED,
    PERMISSIONS.SLOT_MANAGE_ASSIGNED,
    PERMISSIONS.AVAILABILITY_BULK_MANAGE_ASSIGNED,
    PERMISSIONS.ALLOCATION_MANAGE_ASSIGNED,
    PERMISSIONS.GUARD_MANAGE_ASSIGNED,
    PERMISSIONS.BOOKING_READ_ASSIGNED_FACILITY,
    PERMISSIONS.OCCUPANCY_READ_ASSIGNED,
    PERMISSIONS.ACCESS_LOG_READ_ASSIGNED,
    PERMISSIONS.REVENUE_READ_ASSIGNED_ORG,
    PERMISSIONS.ANALYTICS_CORPORATE,
    PERMISSIONS.REPORT_EXPORT_ASSIGNED,
  ],
  [ROLES.SECURITY_GUARD]: [
    PERMISSIONS.NOTIFICATIONS_READ_OWN,
    PERMISSIONS.PROFILE_MANAGE_OWN,
    PERMISSIONS.FACILITY_READ_ASSIGNED,
    PERMISSIONS.ACCESS_VERIFY_ASSIGNED,
    PERMISSIONS.VEHICLE_CHECKIN_ASSIGNED,
    PERMISSIONS.VEHICLE_CHECKOUT_ASSIGNED,
    PERMISSIONS.OCCUPANCY_READ_ASSIGNED,
    PERMISSIONS.ACCESS_LOG_READ_ASSIGNED,
    PERMISSIONS.INCIDENT_REPORT_ASSIGNED,
  ],
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
};

export const ROLE_DASHBOARD_ROUTES: Record<UserRole, string> = {
  [ROLES.DRIVER]: '/driver/dashboard',
  [ROLES.PARKING_OWNER]: '/owner/dashboard',
  [ROLES.CORPORATE_MANAGER]: '/corporate/dashboard',
  [ROLES.SECURITY_GUARD]: '/security/dashboard',
  [ROLES.ADMIN]: '/admin/dashboard',
};

const LEGACY_ROLE_MAP: Record<string, UserRole> = {
  driver: ROLES.DRIVER,
  DRIVER: ROLES.DRIVER,
  owner: ROLES.PARKING_OWNER,
  PARKING_OWNER: ROLES.PARKING_OWNER,
  corporate: ROLES.CORPORATE_MANAGER,
  CORPORATE_MANAGER: ROLES.CORPORATE_MANAGER,
  guard: ROLES.SECURITY_GUARD,
  SECURITY_GUARD: ROLES.SECURITY_GUARD,
  admin: ROLES.ADMIN,
  ADMIN: ROLES.ADMIN,
};

export function normalizeRole(role?: string | null): UserRole | null {
  if (!role) return null;
  return LEGACY_ROLE_MAP[role.trim()] || null;
}

export function normalizeRoles(roles?: string[] | null): UserRole[] {
  if (!Array.isArray(roles)) return [];
  const unique = new Set<UserRole>();
  for (const r of roles) {
    const norm = normalizeRole(r);
    if (norm) unique.add(norm);
  }
  return Array.from(unique);
}

export function computeEffectivePermissions(
  activeRole: UserRole,
  overrides?: { grant?: string[]; revoke?: string[] }
): Permission[] {
  const base = new Set<Permission>(ROLE_PERMISSIONS[activeRole] || []);
  const allValid = new Set<string>(Object.values(PERMISSIONS));

  if (overrides?.grant) {
    for (const p of overrides.grant) {
      if (allValid.has(p)) base.add(p as Permission);
    }
  }
  if (overrides?.revoke) {
    for (const p of overrides.revoke) {
      base.delete(p as Permission);
    }
  }
  return Array.from(base);
}
