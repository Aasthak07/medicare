import { Router } from 'express';
import { doctorController } from '../controllers/doctor.controller.js';
import { validate } from '../middleware/validate.js';
import {
  doctorIdParamsSchema,
  doctorSlotsQuerySchema,
  listDoctorsQuerySchema,
} from '../validators/doctor.validator.js';

const router = Router();

router.get('/specializations', doctorController.listSpecializations);
router.get('/', validate({ query: listDoctorsQuerySchema }), doctorController.listDoctors);
router.get('/:id', validate({ params: doctorIdParamsSchema }), doctorController.getDoctorById);
router.get(
  '/:id/slots',
  validate({ params: doctorIdParamsSchema, query: doctorSlotsQuerySchema }),
  doctorController.getDoctorSlots
);

export default router;
