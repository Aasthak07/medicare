import { Router } from 'express';
import { dashboardController } from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get(
  '/patient',
  authenticate,
  authorize('PATIENT'),
  dashboardController.patient
);

router.get(
  '/doctor',
  authenticate,
  authorize('DOCTOR'),
  dashboardController.doctor
);

router.get(
  '/pharmacist',
  authenticate,
  authorize('PHARMACIST', 'ADMIN'),
  dashboardController.pharmacist
);

router.get(
  '/admin',
  authenticate,
  authorize('ADMIN'),
  dashboardController.admin
);

export default router;
