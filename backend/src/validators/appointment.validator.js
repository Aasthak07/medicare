import { z } from 'zod';
import { parseDateYMDToUTCDate } from '../utils/slots.js';

const dateYMDSchema = z
  .string()
  .trim()
  .refine((val) => parseDateYMDToUTCDate(val) !== null, {
    message: 'appointmentDate must be a valid YYYY-MM-DD date.',
  });

const slotTimeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'slotTime must be in HH:MM 24-hour format.');

export const createAppointmentSchema = z.object({
  doctorId: z.string().uuid('Invalid doctorId.'),
  appointmentDate: dateYMDSchema,
  slotTime: slotTimeSchema,
  reason: z
    .string()
    .trim()
    .min(3, 'Please provide a brief reason for the visit (at least 3 characters).')
    .max(500, 'Reason cannot exceed 500 characters.'),
});

export const appointmentIdParamsSchema = z.object({
  id: z.string().uuid('Invalid appointment ID format.'),
});

export const listAppointmentsQuerySchema = z.object({
  timeframe: z.enum(['upcoming', 'past', 'all']).optional(),
  status: z.enum(['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const rescheduleAppointmentSchema = z.object({
  appointmentDate: dateYMDSchema,
  slotTime: slotTimeSchema,
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['COMPLETED', 'NO_SHOW']),
});
