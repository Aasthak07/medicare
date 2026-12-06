import { Router } from 'express';
import { appointmentController } from '../controllers/appointment.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  appointmentIdParamsSchema,
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
} from '../validators/appointment.validator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('PATIENT'),
  validate({ body: createAppointmentSchema }),
  appointmentController.createAppointment
);

router.get(
  '/',
  authenticate,
  authorize('PATIENT', 'DOCTOR', 'ADMIN'),
  validate({ query: listAppointmentsQuerySchema }),
  appointmentController.listAppointments
);

router.patch(
  '/:id/cancel',
  authenticate,
  authorize('PATIENT', 'DOCTOR', 'ADMIN'),
  validate({ params: appointmentIdParamsSchema }),
  appointmentController.cancelAppointment
);

router.patch(
  '/:id/reschedule',
  authenticate,
  authorize('PATIENT', 'DOCTOR', 'ADMIN'),
  validate({ params: appointmentIdParamsSchema, body: rescheduleAppointmentSchema }),
  appointmentController.rescheduleAppointment
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('DOCTOR', 'ADMIN'),
  validate({ params: appointmentIdParamsSchema, body: updateAppointmentStatusSchema }),
  appointmentController.updateAppointmentStatus
);

export default router;
