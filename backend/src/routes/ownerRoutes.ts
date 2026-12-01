import { Router } from 'express';
import { getOwnerOverview, requestPayout } from '../controllers/ownerAnalyticsController.js';
import { authenticateUser, authorizeRoles, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles(ROLES.PARKING_OWNER, ROLES.ADMIN));

router.get('/overview', requirePermission(PERMISSIONS.EARNINGS_READ_OWN), getOwnerOverview);
router.post('/payout', requirePermission(PERMISSIONS.PAYOUT_REQUEST_OWN), requestPayout);

export default router;
