import { Router } from 'express';
import { appointmentController } from '../controllers/appointment.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get(
  '/queue',
  authenticate,
  authorize('DOCTOR'),
  appointmentController.getDoctorQueue
);

export default router;
