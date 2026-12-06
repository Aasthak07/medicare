import { z } from 'zod';
import { parseDateYMDToUTCDate } from '../utils/slots.js';

const expiryDateSchema = z
  .string()
  .trim()
  .refine((val) => parseDateYMDToUTCDate(val) !== null, {
    message: 'expiryDate must be a valid YYYY-MM-DD date.',
  });

export const medicineIdParamsSchema = z.object({
  id: z.string().uuid('Invalid medicine ID format.'),
});

export const listMedicinesQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  inStockOnly: z.enum(['true', 'false']).optional(),
  excludeExpired: z.enum(['true', 'false']).optional(),
  lowStockOnly: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createMedicineSchema = z.object({
  name: z.string().trim().min(2, 'Medicine name is required.').max(150),
  category: z.string().trim().min(2, 'Category is required.').max(80),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().positive('Price must be greater than 0.').max(100000),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative.').max(1000000),
  expiryDate: expiryDateSchema,
});

export const updateMedicineSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    price: z.coerce.number().positive('Price must be greater than 0.').max(100000).optional(),
    stock: z.coerce.number().int().min(0, 'Stock cannot be negative.').max(1000000).optional(),
    expiryDate: expiryDateSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update.',
  });
