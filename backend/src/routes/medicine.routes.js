import { Router } from 'express';
import { medicineController } from '../controllers/medicine.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createMedicineSchema,
  listMedicinesQuerySchema,
  medicineIdParamsSchema,
  updateMedicineSchema,
} from '../validators/medicine.validator.js';

const router = Router();

router.get('/categories', medicineController.listCategories);

router.get(
  '/low-stock',
  authenticate,
  authorize('PHARMACIST', 'ADMIN'),
  validate({ query: listMedicinesQuerySchema }),
  medicineController.listLowStock
);

router.get(
  '/',
  validate({ query: listMedicinesQuerySchema }),
  medicineController.listMedicines
);

router.get(
  '/:id',
  validate({ params: medicineIdParamsSchema }),
  medicineController.getMedicineById
);

router.post(
  '/',
  authenticate,
  authorize('PHARMACIST', 'ADMIN'),
  validate({ body: createMedicineSchema }),
  medicineController.createMedicine
);

router.put(
  '/:id',
  authenticate,
  authorize('PHARMACIST', 'ADMIN'),
  validate({ params: medicineIdParamsSchema, body: updateMedicineSchema }),
  medicineController.updateMedicine
);

router.delete(
  '/:id',
  authenticate,
  authorize('PHARMACIST', 'ADMIN'),
  validate({ params: medicineIdParamsSchema }),
  medicineController.deleteMedicine
);

export default router;
