import { Router } from 'express';
import { createReview, getReviewsForSpace } from '../controllers/reviewController.js';
import { authenticateUser, authorizeRoles, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

router.get('/spaces/:spaceId', getReviewsForSpace);
router.post(
  '/',
  authenticateUser,
  authorizeRoles(ROLES.DRIVER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.REVIEW_CREATE_OWN),
  createReview
);

export default router;
