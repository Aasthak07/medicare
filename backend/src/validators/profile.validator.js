import { z } from 'zod';

const time24Schema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:MM 24-hour format.');

const timingsSchema = z
  .object({
    days: z
      .array(z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']))
      .min(1, 'Select at least one working day.'),
    start: time24Schema,
    end: time24Schema,
    slotMinutes: z.coerce.number().int().min(10).max(120),
    breakStart: time24Schema.optional(),
    breakEnd: time24Schema.optional(),
  })
  .refine((data) => data.start < data.end, {
    message: 'Shift end time must be after start time.',
    path: ['end'],
  })
  .refine(
    (data) =>
      (!data.breakStart && !data.breakEnd) ||
      (data.breakStart && data.breakEnd && data.breakStart < data.breakEnd),
    {
      message: 'Break end time must be after break start time.',
      path: ['breakEnd'],
    }
  );

export const updateProfileSchema = z.object({
  // Shared user fields
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100)
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'Phone number must be exactly 10 digits.')
    .optional(),

  // Patient health fields
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.string().trim().min(1).max(30).optional(),
  bloodGroup: z
    .enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .optional(),
  address: z.string().trim().max(300).optional(),
  allergies: z.string().trim().max(300).optional(),
  emergencyContact: z.string().trim().max(120).optional(),

  // Doctor profile fields
  specialization: z.string().trim().min(2).max(100).optional(),
  qualifications: z.string().trim().min(2).max(200).optional(),
  experienceYears: z.coerce.number().int().min(0).max(70).optional(),
  consultationFee: z.coerce.number().min(0).max(100000).optional(),
  bio: z.string().trim().min(10).max(1000).optional(),
  timings: timingsSchema.optional(),
  isAvailable: z.boolean().optional(),
});
