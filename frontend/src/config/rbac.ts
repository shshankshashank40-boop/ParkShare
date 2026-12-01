import { UserRole } from '../types/index.ts';

export const ROLES = {
  DRIVER: 'DRIVER',
  PARKING_OWNER: 'PARKING_OWNER',
  CORPORATE_MANAGER: 'CORPORATE_MANAGER',
  SECURITY_GUARD: 'SECURITY_GUARD',
  ADMIN: 'ADMIN',
} as const satisfies Record<string, UserRole>;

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
  NOTIFICATIONS_READ_OWN: 'notifications:read_own',
  PROFILE_MANAGE_OWN: 'profile:manage_own',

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

  FACILITY_READ_ASSIGNED: 'facility:read_assigned',
  ACCESS_VERIFY_ASSIGNED: 'access:verify_assigned',
  VEHICLE_CHECKIN_ASSIGNED: 'vehicle:checkin_assigned',
  VEHICLE_CHECKOUT_ASSIGNED: 'vehicle:checkout_assigned',
  INCIDENT_REPORT_ASSIGNED: 'incident:report_assigned',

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

export const ROLE_DASHBOARD_ROUTES: Record<UserRole, string> = {
  [ROLES.DRIVER]: '/driver/dashboard',
  [ROLES.PARKING_OWNER]: '/owner/dashboard',
  [ROLES.CORPORATE_MANAGER]: '/corporate/dashboard',
  [ROLES.SECURITY_GUARD]: '/security/dashboard',
  [ROLES.ADMIN]: '/admin/dashboard',
};

export const ROLE_LABELS: Record<UserRole, { label: string; badgeClass: string }> = {
  [ROLES.DRIVER]: {
    label: 'Driver',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  [ROLES.PARKING_OWNER]: {
    label: 'Parking Owner',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  [ROLES.CORPORATE_MANAGER]: {
    label: 'Corporate Manager',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  [ROLES.SECURITY_GUARD]: {
    label: 'Security Guard',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  [ROLES.ADMIN]: {
    label: 'Administrator',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export function getDashboardRoute(role?: UserRole | null): string {
  if (!role) return '/login';
  return ROLE_DASHBOARD_ROUTES[role] || '/driver/dashboard';
}
