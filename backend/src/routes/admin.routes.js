import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminListQuerySchema,
  createDoctorSchema,
  createPatientSchema,
  exportQuerySchema,
  globalSearchQuerySchema,
  idParamSchema,
  toggleActiveSchema,
  updateDoctorSchema,
  updatePatientSchema,
} from '../validators/admin.validator.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

// Doctors management
router.get(
  '/doctors',
  validate({ query: adminListQuerySchema }),
  adminController.listDoctors
);
router.post(
  '/doctors',
  validate({ body: createDoctorSchema }),
  adminController.createDoctor
);
router.put(
  '/doctors/:id',
  validate({ params: idParamSchema, body: updateDoctorSchema }),
  adminController.updateDoctor
);
router.patch(
  '/doctors/:id/status',
  validate({ params: idParamSchema, body: toggleActiveSchema }),
  adminController.toggleDoctorStatus
);
router.delete(
  '/doctors/:id',
  validate({ params: idParamSchema }),
  adminController.deleteDoctor
);

// Patients management
router.get(
  '/patients',
  validate({ query: adminListQuerySchema }),
  adminController.listPatients
);
router.post(
  '/patients',
  validate({ body: createPatientSchema }),
  adminController.createPatient
);
router.put(
  '/patients/:id',
  validate({ params: idParamSchema, body: updatePatientSchema }),
  adminController.updatePatient
);
router.patch(
  '/patients/:id/status',
  validate({ params: idParamSchema, body: toggleActiveSchema }),
  adminController.togglePatientStatus
);
router.delete(
  '/patients/:id',
  validate({ params: idParamSchema }),
  adminController.deletePatient
);

// Global search & CSV exports
router.get(
  '/search',
  validate({ query: globalSearchQuerySchema }),
  adminController.globalSearch
);
router.get(
  '/export/appointments',
  validate({ query: exportQuerySchema }),
  adminController.exportAppointments
);
router.get(
  '/export/orders',
  validate({ query: exportQuerySchema }),
  adminController.exportOrders
);

export default router;
