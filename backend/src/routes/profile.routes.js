import { Router } from 'express';
import { profileController } from '../controllers/profile.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/profile.validator.js';

const ALL_ROLES = ['ADMIN', 'DOCTOR', 'PATIENT', 'PHARMACIST'];

const router = Router();

router.get('/', authenticate, authorize(...ALL_ROLES), profileController.getProfile);
router.put(
  '/',
  authenticate,
  authorize(...ALL_ROLES),
  validate({ body: updateProfileSchema }),
  profileController.updateProfile
);

export default router;
