import { Router } from 'express';
import { labController } from '../controllers/lab.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadLabReport } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createLabBookingSchema,
  labBookingIdParamsSchema,
  listLabBookingsQuerySchema,
  updateLabBookingStatusSchema,
} from '../validators/lab.validator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('PATIENT', 'DOCTOR'),
  validate({ body: createLabBookingSchema }),
  labController.createLabBooking
);

router.get(
  '/',
  authenticate,
  authorize('PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'),
  validate({ query: listLabBookingsQuerySchema }),
  labController.listLabBookings
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('ADMIN', 'PHARMACIST'),
  validate({ params: labBookingIdParamsSchema }),
  uploadLabReport.single('report'),
  validate({ body: updateLabBookingStatusSchema }),
  labController.updateLabBookingStatus
);

router.get(
  '/:id/report',
  authenticate,
  authorize('PATIENT', 'ADMIN', 'DOCTOR'),
  validate({ params: labBookingIdParamsSchema }),
  labController.downloadReport
);

export default router;
