import { Router } from 'express';
import {
  getDriverDashboard,
  addFavoriteSpace,
  removeFavoriteSpace,
} from '../controllers/driverController.js';
import { authenticateUser, authorizeRoles, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles(ROLES.DRIVER, ROLES.ADMIN));

router.get(
  '/dashboard',
  requirePermission(PERMISSIONS.BOOKING_READ_OWN),
  getDriverDashboard
);
router.post(
  '/favorites/:spaceId',
  requirePermission(PERMISSIONS.FAVORITE_MANAGE_OWN),
  addFavoriteSpace
);
router.delete(
  '/favorites/:spaceId',
  requirePermission(PERMISSIONS.FAVORITE_MANAGE_OWN),
  removeFavoriteSpace
);

export default router;
