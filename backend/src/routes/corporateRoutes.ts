import { Router } from 'express';
import {
  requestCorporateOnboarding,
  getMyCorporateOnboardingStatus,
  getCorporateFacilities,
  createBulkSpaces,
  updateSpaceAllocation,
  configureNighttimeRelease,
  assignSecurityGuard,
  removeSecurityGuard,
  getCorporateAnalytics,
  exportBookingsCsv,
} from '../controllers/corporateController.js';
import {
  authenticateUser,
  authorizeRoles,
  requirePermission,
  verifyOrganizationAccess,
} from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

router.use(authenticateUser);

// Organization onboarding workflow (available to Drivers / Owners before approval)
router.post(
  '/onboarding',
  requirePermission(PERMISSIONS.CORPORATE_ONBOARDING_REQUEST),
  requestCorporateOnboarding
);
router.get('/onboarding/me', getMyCorporateOnboardingStatus);

// Strictly scoped Corporate Manager routes
router.use(authorizeRoles(ROLES.CORPORATE_MANAGER, ROLES.ADMIN));

router.get(
  '/facilities',
  requirePermission(PERMISSIONS.FACILITY_MANAGE_ASSIGNED),
  getCorporateFacilities
);

router.post(
  '/facilities/:facilityId/bulk-slots',
  requirePermission(PERMISSIONS.SLOT_MANAGE_ASSIGNED),
  verifyOrganizationAccess('facilityId'),
  createBulkSpaces
);

router.patch(
  '/facilities/:facilityId/spaces/:spaceId/allocation',
  requirePermission(PERMISSIONS.ALLOCATION_MANAGE_ASSIGNED),
  verifyOrganizationAccess('facilityId'),
  updateSpaceAllocation
);

router.post(
  '/facilities/:facilityId/nighttime-release',
  requirePermission(PERMISSIONS.AVAILABILITY_BULK_MANAGE_ASSIGNED),
  verifyOrganizationAccess('facilityId'),
  configureNighttimeRelease
);

router.post(
  '/facilities/:facilityId/assign-guard',
  requirePermission(PERMISSIONS.GUARD_MANAGE_ASSIGNED),
  verifyOrganizationAccess('facilityId'),
  assignSecurityGuard
);

router.delete(
  '/facilities/:facilityId/guards/:guardId',
  requirePermission(PERMISSIONS.GUARD_MANAGE_ASSIGNED),
  verifyOrganizationAccess('facilityId'),
  removeSecurityGuard
);

router.get(
  '/facilities/:facilityId/analytics',
  requirePermission(PERMISSIONS.ANALYTICS_CORPORATE),
  verifyOrganizationAccess('facilityId'),
  getCorporateAnalytics
);

router.get(
  '/facilities/:facilityId/export-csv',
  requirePermission(PERMISSIONS.REPORT_EXPORT_ASSIGNED),
  verifyOrganizationAccess('facilityId'),
  exportBookingsCsv
);

export default router;
