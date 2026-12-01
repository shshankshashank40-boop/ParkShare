import { Router } from 'express';
import {
  getAssignedFacilities,
  scanOrVerifyPass,
  checkInVehicle,
  checkOutVehicle,
  getFacilityOccupancy,
  getAccessLogs,
  reportIncident,
} from '../controllers/guardController.js';
import {
  authenticateUser,
  authorizeRoles,
  requirePermission,
  verifyFacilityAccess,
} from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

router.use(authenticateUser);

router.get(
  '/my-facilities',
  authorizeRoles(ROLES.SECURITY_GUARD, ROLES.ADMIN),
  requirePermission(PERMISSIONS.FACILITY_READ_ASSIGNED),
  getAssignedFacilities
);

router.post(
  '/verify-pass',
  authorizeRoles(ROLES.SECURITY_GUARD, ROLES.ADMIN),
  requirePermission(PERMISSIONS.ACCESS_VERIFY_ASSIGNED),
  scanOrVerifyPass
);

router.post(
  '/check-in',
  authorizeRoles(ROLES.SECURITY_GUARD, ROLES.ADMIN),
  requirePermission(PERMISSIONS.VEHICLE_CHECKIN_ASSIGNED),
  checkInVehicle
);

router.post(
  '/check-out',
  authorizeRoles(ROLES.SECURITY_GUARD, ROLES.ADMIN),
  requirePermission(PERMISSIONS.VEHICLE_CHECKOUT_ASSIGNED),
  checkOutVehicle
);

router.post(
  '/incidents',
  authorizeRoles(ROLES.SECURITY_GUARD, ROLES.ADMIN),
  requirePermission(PERMISSIONS.INCIDENT_REPORT_ASSIGNED),
  verifyFacilityAccess('facilityId'),
  reportIncident
);

router.get(
  '/facilities/:facilityId/occupancy',
  authorizeRoles(ROLES.SECURITY_GUARD, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.OCCUPANCY_READ_ASSIGNED),
  verifyFacilityAccess('facilityId'),
  getFacilityOccupancy
);

router.get(
  '/facilities/:facilityId/logs',
  authorizeRoles(ROLES.SECURITY_GUARD, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.ACCESS_LOG_READ_ASSIGNED),
  verifyFacilityAccess('facilityId'),
  getAccessLogs
);

export default router;
