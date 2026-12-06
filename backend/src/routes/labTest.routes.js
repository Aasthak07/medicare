import { Router } from 'express';
import { labController } from '../controllers/lab.controller.js';
import { validate } from '../middleware/validate.js';
import { listLabTestsQuerySchema } from '../validators/lab.validator.js';

const router = Router();

router.get('/', validate({ query: listLabTestsQuerySchema }), labController.listLabTests);

export default router;
