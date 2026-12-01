import { Router } from 'express';
import {
  createFacility,
  getMyFacilities,
  getFacilityById,
  updateFacility,
  deleteFacility,
  addParkingSpace,
  updateParkingSpace,
  deleteParkingSpace,
  setAvailabilitySchedule,
  getAvailabilitySchedule,
  searchParking,
  getParkingSpaceDetails,
  getSmartPricing,
} from '../controllers/parkingController.js';
import {
  authenticateUser,
  authorizeRoles,
  optionalAuth,
  requirePermission,
  verifyFacilityAccess,
  verifyResourceOwnership,
} from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

// Public / Driver discovery endpoints
router.get('/search', optionalAuth, searchParking);
router.get('/spaces/:id', optionalAuth, getParkingSpaceDetails);
router.get('/facilities/:id', optionalAuth, getFacilityById);

// Protected Owner / Corporate endpoints
router.get(
  '/facilities/:facilityId/smart-pricing',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  verifyFacilityAccess('facilityId'),
  getSmartPricing
);

router.post(
  '/facilities',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  createFacility
);

router.get(
  '/my-facilities',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.LISTING_READ_OWN),
  getMyFacilities
);

router.patch(
  '/facilities/:id',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.LISTING_UPDATE_OWN),
  verifyResourceOwnership('facility', 'id'),
  updateFacility
);

router.delete(
  '/facilities/:id',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.LISTING_DELETE_OWN),
  verifyResourceOwnership('facility', 'id'),
  deleteFacility
);

router.post(
  '/facilities/:facilityId/spaces',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  verifyFacilityAccess('facilityId'),
  addParkingSpace
);

router.patch(
  '/spaces/:spaceId',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  verifyResourceOwnership('space', 'spaceId'),
  updateParkingSpace
);

router.delete(
  '/spaces/:spaceId',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  verifyResourceOwnership('space', 'spaceId'),
  deleteParkingSpace
);

router.post(
  '/spaces/:spaceId/schedules',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  verifyResourceOwnership('space', 'spaceId'),
  setAvailabilitySchedule
);

router.get(
  '/spaces/:spaceId/schedules',
  authenticateUser,
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  verifyResourceOwnership('space', 'spaceId'),
  getAvailabilitySchedule
);

export default router;
