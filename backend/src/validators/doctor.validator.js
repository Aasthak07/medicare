import { z } from 'zod';
import { parseDateYMDToUTCDate } from '../utils/slots.js';

export const listDoctorsQuerySchema = z.object({
  search: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  minExperience: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  minFee: z.coerce.number().min(0).optional(),
  maxFee: z.coerce.number().min(0).optional(),
  availability: z.enum(['today', 'tomorrow']).optional(),
  sort: z.enum(['rating', 'fees_asc', 'experience']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const doctorIdParamsSchema = z.object({
  id: z.string().uuid('Invalid doctor ID format.'),
});

export const doctorSlotsQuerySchema = z.object({
  date: z
    .string()
    .trim()
    .refine((val) => parseDateYMDToUTCDate(val) !== null, {
      message: 'date query parameter must be a valid YYYY-MM-DD date.',
    }),
});
