import { z } from 'zod';
import { parseDateYMDToUTCDate } from '../utils/slots.js';

export const listLabTestsQuerySchema = z.object({
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createLabBookingSchema = z.object({
  labTestId: z.string().uuid('Invalid labTestId.'),
  bookingDate: z
    .string()
    .trim()
    .refine((val) => parseDateYMDToUTCDate(val) !== null, {
      message: 'bookingDate must be a valid YYYY-MM-DD date.',
    }),
  prescriptionId: z.string().uuid('Invalid prescriptionId.').optional(),
  patientId: z.string().uuid('Invalid patientId.').optional(),
});

export const labBookingIdParamsSchema = z.object({
  id: z.string().uuid('Invalid lab booking ID format.'),
});

export const listLabBookingsQuerySchema = z.object({
  status: z.enum(['BOOKED', 'SAMPLE_COLLECTED', 'REPORT_READY']).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const updateLabBookingStatusSchema = z.object({
  status: z.enum(['SAMPLE_COLLECTED', 'REPORT_READY']),
});
