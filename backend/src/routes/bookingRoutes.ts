import { Router } from 'express';
import {
  createHold,
  initiatePayment,
  verifyPayment,
  getBookingDetails,
  getMyBookings,
  getOwnerBookings,
  cancelMyBooking,
  getReceipt,
  handleRazorpayWebhook,
  raiseBookingDispute,
  getMyDisputes,
} from '../controllers/bookingController.js';
import {
  authenticateUser,
  authorizeRoles,
  requirePermission,
  verifyResourceOwnership,
} from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

// Webhook endpoint (unauthenticated, signature-verified)
router.post('/webhook', handleRazorpayWebhook);

// Authenticated booking endpoints
router.use(authenticateUser);

router.post(
  '/hold',
  authorizeRoles(ROLES.DRIVER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.BOOKING_CREATE),
  createHold
);

router.get(
  '/my',
  authorizeRoles(ROLES.DRIVER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.BOOKING_READ_OWN),
  getMyBookings
);

router.get(
  '/owner',
  authorizeRoles(ROLES.PARKING_OWNER, ROLES.CORPORATE_MANAGER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.BOOKING_READ_OWNED_LISTINGS),
  getOwnerBookings
);

router.get(
  '/disputes/my',
  requirePermission(PERMISSIONS.DISPUTE_CREATE_OWN),
  getMyDisputes
);

router.get('/:id', verifyResourceOwnership('booking', 'id'), getBookingDetails);
router.get('/:id/receipt', verifyResourceOwnership('booking', 'id'), getReceipt);

router.post(
  '/:id/cancel',
  authorizeRoles(ROLES.DRIVER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.BOOKING_CANCEL_OWN),
  verifyResourceOwnership('booking', 'id'),
  cancelMyBooking
);

router.post(
  '/:id/dispute',
  requirePermission(PERMISSIONS.DISPUTE_CREATE_OWN),
  verifyResourceOwnership('booking', 'id'),
  raiseBookingDispute
);

router.post(
  '/:bookingId/pay',
  authorizeRoles(ROLES.DRIVER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.BOOKING_CREATE),
  verifyResourceOwnership('booking', 'bookingId'),
  initiatePayment
);

router.post(
  '/:bookingId/verify-payment',
  authorizeRoles(ROLES.DRIVER, ROLES.ADMIN),
  requirePermission(PERMISSIONS.BOOKING_CREATE),
  verifyResourceOwnership('booking', 'bookingId'),
  verifyPayment
);

export default router;
