import { z } from 'zod';

const orderItemSchema = z.object({
  medicineId: z.string().uuid('Invalid medicineId.'),
  qty: z.coerce.number().int().min(1, 'Quantity must be at least 1.').max(500),
});

export const createOrderSchema = z.object({
  prescriptionId: z.string().uuid('Invalid prescriptionId.').nullable().optional(),
  items: z.array(orderItemSchema).min(1, 'Order must contain at least one item.'),
});

export const orderIdParamsSchema = z.object({
  id: z.string().uuid('Invalid order ID format.'),
});

export const listOrdersQuerySchema = z.object({
  status: z.enum(['PENDING', 'DELIVERED', 'CANCELLED']).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['DELIVERED', 'CANCELLED']),
});
