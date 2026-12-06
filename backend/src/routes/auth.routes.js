import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from '../validators/auth.validator.js';

const ALL_ROLES = ['ADMIN', 'DOCTOR', 'PATIENT', 'PHARMACIST'];

const router = Router();

router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/login', validate({ body: loginSchema }), authController.login);

router.get('/me', authenticate, authorize(...ALL_ROLES), authController.me);
router.put(
  '/change-password',
  authenticate,
  authorize(...ALL_ROLES),
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;
