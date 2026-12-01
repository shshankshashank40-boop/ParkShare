import { Router } from 'express';
import {
  getAdminOverview,
  getListingsForAdmin,
  updateListingVerification,
  getAllUsers,
  updateUserAccess,
  getCorporateRequests,
  reviewCorporateRequest,
  getAllBookings,
  getAllPayments,
  issuePaymentRefund,
  getDisputes,
  resolveDispute,
  getSystemAuditLogs,
  getPlatformSettings,
  updatePlatformSettings,
} from '../controllers/adminController.js';
import { authenticateUser, authorizeRoles, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles(ROLES.ADMIN));

router.get('/overview', requirePermission(PERMISSIONS.PLATFORM_OVERVIEW), getAdminOverview);
router.get('/listings', requirePermission(PERMISSIONS.LISTING_MANAGE_ALL), getListingsForAdmin);
router.patch('/listings/:id/verification', requirePermission(PERMISSIONS.LISTING_APPROVE), updateListingVerification);
router.get('/users', requirePermission(PERMISSIONS.USERS_MANAGE), getAllUsers);
router.patch('/users/:id/access', requirePermission(PERMISSIONS.ROLES_MANAGE, PERMISSIONS.USERS_MANAGE), updateUserAccess);
router.get('/corporate-requests', requirePermission(PERMISSIONS.CORPORATE_APPROVE), getCorporateRequests);
router.patch('/corporate-requests/:id', requirePermission(PERMISSIONS.CORPORATE_APPROVE), reviewCorporateRequest);
router.get('/bookings', requirePermission(PERMISSIONS.BOOKING_READ_ALL), getAllBookings);
router.get('/payments', requirePermission(PERMISSIONS.PAYMENT_MANAGE_ALL), getAllPayments);
router.post('/payments/:bookingId/refund', requirePermission(PERMISSIONS.REFUND_MANAGE_ALL), issuePaymentRefund);
router.get('/disputes', requirePermission(PERMISSIONS.DISPUTE_MANAGE_ALL), getDisputes);
router.patch('/disputes/:id/resolve', requirePermission(PERMISSIONS.DISPUTE_MANAGE_ALL), resolveDispute);
router.get('/audit-logs', requirePermission(PERMISSIONS.AUDIT_READ), getSystemAuditLogs);
router.get('/settings', requirePermission(PERMISSIONS.SETTINGS_MANAGE), getPlatformSettings);
router.patch('/settings', requirePermission(PERMISSIONS.SETTINGS_MANAGE), updatePlatformSettings);

export default router;
