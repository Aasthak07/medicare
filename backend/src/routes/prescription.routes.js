import { Router } from 'express';
import { prescriptionController } from '../controllers/prescription.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createPrescriptionSchema,
  listPrescriptionsQuerySchema,
  prescriptionIdParamsSchema,
  updatePrescriptionSchema,
} from '../validators/prescription.validator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('DOCTOR'),
  validate({ body: createPrescriptionSchema }),
  prescriptionController.createPrescription
);

router.put(
  '/:id',
  authenticate,
  authorize('DOCTOR'),
  validate({ params: prescriptionIdParamsSchema, body: updatePrescriptionSchema }),
  prescriptionController.updatePrescription
);

router.get(
  '/',
  authenticate,
  authorize('PATIENT', 'DOCTOR', 'ADMIN'),
  validate({ query: listPrescriptionsQuerySchema }),
  prescriptionController.listPrescriptions
);

router.get(
  '/:id',
  authenticate,
  authorize('PATIENT', 'DOCTOR', 'ADMIN'),
  validate({ params: prescriptionIdParamsSchema }),
  prescriptionController.getPrescriptionById
);

export default router;
