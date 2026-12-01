import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  switchRole,
  updateProfile,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  switchRoleSchema,
  updateProfileSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', validateRequest(registerSchema), register);
router.post('/login', validateRequest(loginSchema), login);
router.post('/logout', logout);
router.post('/forgot-password', validateRequest(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validateRequest(resetPasswordSchema), resetPassword);
router.get('/me', authenticate, getMe);
router.post('/switch-role', authenticate, validateRequest(switchRoleSchema), switchRole);
router.patch('/profile', authenticate, validateRequest(updateProfileSchema), updateProfile);

export default router;
