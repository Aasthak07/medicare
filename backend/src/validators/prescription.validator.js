import { z } from 'zod';

const prescriptionItemSchema = z.object({
  medicineId: z.string().uuid('Invalid medicineId.'),
  dose: z.string().trim().min(1, 'Dose is required.').max(100),
  frequency: z.string().trim().min(1, 'Frequency is required.').max(100),
  duration: z.string().trim().min(1, 'Duration is required.').max(100),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1.').max(1000),
});

export const createPrescriptionSchema = z.object({
  appointmentId: z.string().uuid('Invalid appointmentId.'),
  notes: z.string().trim().max(2000).optional(),
  items: z
    .array(prescriptionItemSchema)
    .min(1, 'A prescription must include at least one medicine.'),
});

export const updatePrescriptionSchema = z
  .object({
    notes: z.string().trim().max(2000).optional(),
    items: z
      .array(prescriptionItemSchema)
      .min(1, 'A prescription must include at least one medicine.')
      .optional(),
  })
  .refine((data) => data.notes !== undefined || data.items !== undefined, {
    message: 'Provide notes or items to update.',
  });

export const prescriptionIdParamsSchema = z.object({
  id: z.string().uuid('Invalid prescription ID format.'),
});

export const listPrescriptionsQuerySchema = z.object({
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
