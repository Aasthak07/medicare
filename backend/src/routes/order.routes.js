import { Router } from 'express';
import { orderController } from '../controllers/order.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamsSchema,
  updateOrderStatusSchema,
} from '../validators/order.validator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('PATIENT'),
  validate({ body: createOrderSchema }),
  orderController.createOrder
);

router.get(
  '/',
  authenticate,
  authorize('PATIENT', 'PHARMACIST', 'ADMIN'),
  validate({ query: listOrdersQuerySchema }),
  orderController.listOrders
);

router.get(
  '/:id',
  authenticate,
  authorize('PATIENT', 'PHARMACIST', 'ADMIN'),
  validate({ params: orderIdParamsSchema }),
  orderController.getOrderById
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('PHARMACIST', 'ADMIN'),
  validate({ params: orderIdParamsSchema, body: updateOrderStatusSchema }),
  orderController.updateOrderStatus
);

export default router;
