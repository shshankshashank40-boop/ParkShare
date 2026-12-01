import { Router } from 'express';
import {
  getMyVehicles,
  addVehicle,
  updateVehicle,
  deleteVehicle,
  setDefaultVehicle,
} from '../controllers/vehicleController.js';
import {
  authenticateUser,
  authorizeRoles,
  requirePermission,
  verifyResourceOwnership,
} from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { createVehicleSchema, updateVehicleSchema } from '../validators/vehicleValidators.js';
import { PERMISSIONS, ROLES } from '../config/rbac.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles(ROLES.DRIVER, ROLES.ADMIN));
router.use(requirePermission(PERMISSIONS.VEHICLE_MANAGE_OWN));

router.get('/', getMyVehicles);
router.post('/', validateRequest(createVehicleSchema), addVehicle);
router.patch('/:id', verifyResourceOwnership('vehicle', 'id'), validateRequest(updateVehicleSchema), updateVehicle);
router.delete('/:id', verifyResourceOwnership('vehicle', 'id'), deleteVehicle);
router.post('/:id/set-default', verifyResourceOwnership('vehicle', 'id'), setDefaultVehicle);

export default router;
