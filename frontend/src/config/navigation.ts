import {
  LayoutDashboard,
  Search,
  Calendar,
  Car,
  User as UserIcon,
  Layers,
  Building2,
  Shield,
  QrCode,
  FileText,
  Users,
  AlertTriangle,
  Settings,
  CheckSquare,
  CreditCard,
  TrendingUp,
} from 'lucide-react';
import { UserRole } from '../types/index.ts';
import { PERMISSIONS, Permission, ROLES } from './rbac.ts';

export interface NavItemConfig {
  label: string;
  icon: any;
  route: string;
  permission: Permission;
  children?: NavItemConfig[];
}

export const ROLE_NAVIGATION: Record<UserRole, NavItemConfig[]> = {
  [ROLES.DRIVER]: [
    {
      label: 'Driver Dashboard',
      icon: LayoutDashboard,
      route: '/driver/dashboard',
      permission: PERMISSIONS.BOOKING_READ_OWN,
    },
    {
      label: 'Find Parking',
      icon: Search,
      route: '/search',
      permission: PERMISSIONS.PARKING_SEARCH,
    },
    {
      label: 'My Passes & History',
      icon: Calendar,
      route: '/bookings',
      permission: PERMISSIONS.BOOKING_READ_OWN,
    },
    {
      label: 'My Vehicles',
      icon: Car,
      route: '/vehicles',
      permission: PERMISSIONS.VEHICLE_MANAGE_OWN,
    },
    {
      label: 'Profile & Settings',
      icon: UserIcon,
      route: '/profile',
      permission: PERMISSIONS.PROFILE_MANAGE_OWN,
    },
  ],
  [ROLES.PARKING_OWNER]: [
    {
      label: 'Owner Dashboard',
      icon: LayoutDashboard,
      route: '/owner/dashboard',
      permission: PERMISSIONS.EARNINGS_READ_OWN,
    },
    {
      label: 'My Spaces & Availability',
      icon: Layers,
      route: '/owner/dashboard?tab=spaces',
      permission: PERMISSIONS.LISTING_READ_OWN,
    },
    {
      label: 'Bookings & Sessions',
      icon: Calendar,
      route: '/owner/dashboard?tab=bookings',
      permission: PERMISSIONS.BOOKING_READ_OWNED_LISTINGS,
    },
    {
      label: 'Earnings & Payouts',
      icon: CreditCard,
      route: '/owner/dashboard?tab=earnings',
      permission: PERMISSIONS.EARNINGS_READ_OWN,
    },
    {
      label: 'Profile & Payout UPI',
      icon: UserIcon,
      route: '/profile',
      permission: PERMISSIONS.PROFILE_MANAGE_OWN,
    },
  ],
  [ROLES.CORPORATE_MANAGER]: [
    {
      label: 'Corporate Dashboard',
      icon: LayoutDashboard,
      route: '/corporate/dashboard',
      permission: PERMISSIONS.FACILITY_MANAGE_ASSIGNED,
    },
    {
      label: 'Facilities & Slots',
      icon: Building2,
      route: '/corporate/dashboard?tab=slots',
      permission: PERMISSIONS.SLOT_MANAGE_ASSIGNED,
    },
    {
      label: 'Security Guards',
      icon: Shield,
      route: '/corporate/dashboard?tab=guards',
      permission: PERMISSIONS.GUARD_MANAGE_ASSIGNED,
    },
    {
      label: 'Reservations & Logs',
      icon: TrendingUp,
      route: '/corporate/dashboard?tab=analytics',
      permission: PERMISSIONS.ANALYTICS_CORPORATE,
    },
    {
      label: 'Profile & Settings',
      icon: UserIcon,
      route: '/profile',
      permission: PERMISSIONS.PROFILE_MANAGE_OWN,
    },
  ],
  [ROLES.SECURITY_GUARD]: [
    {
      label: 'Security Dashboard',
      icon: Shield,
      route: '/security/dashboard',
      permission: PERMISSIONS.FACILITY_READ_ASSIGNED,
    },
    {
      label: 'QR Gate Scanner',
      icon: QrCode,
      route: '/security/dashboard?view=scanner',
      permission: PERMISSIONS.ACCESS_VERIFY_ASSIGNED,
    },
    {
      label: 'Occupancy & Logs',
      icon: FileText,
      route: '/security/dashboard?view=occupancy',
      permission: PERMISSIONS.OCCUPANCY_READ_ASSIGNED,
    },
    {
      label: 'Profile & Settings',
      icon: UserIcon,
      route: '/profile',
      permission: PERMISSIONS.PROFILE_MANAGE_OWN,
    },
  ],
  [ROLES.ADMIN]: [
    {
      label: 'Platform Overview',
      icon: LayoutDashboard,
      route: '/admin/dashboard',
      permission: PERMISSIONS.PLATFORM_OVERVIEW,
    },
    {
      label: 'Listing Approvals',
      icon: CheckSquare,
      route: '/admin/dashboard?tab=listings',
      permission: PERMISSIONS.LISTING_APPROVE,
    },
    {
      label: 'Users & Roles',
      icon: Users,
      route: '/admin/dashboard?tab=users',
      permission: PERMISSIONS.USERS_MANAGE,
    },
    {
      label: 'Bookings & Refunds',
      icon: CreditCard,
      route: '/admin/dashboard?tab=payments',
      permission: PERMISSIONS.PAYMENT_MANAGE_ALL,
    },
    {
      label: 'Disputes & Audits',
      icon: AlertTriangle,
      route: '/admin/dashboard?tab=disputes',
      permission: PERMISSIONS.DISPUTE_MANAGE_ALL,
    },
    {
      label: 'Platform Settings',
      icon: Settings,
      route: '/admin/dashboard?tab=settings',
      permission: PERMISSIONS.SETTINGS_MANAGE,
    },
  ],
};
