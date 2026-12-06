import { z } from 'zod';
import { parseDateYMDToUTCDate } from '../utils/slots.js';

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
  });

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, 'Phone number must be exactly 10 digits.');

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid ID format.'),
});

export const adminListQuerySchema = z.object({
  search: z.string().trim().optional(),
  isActive: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createDoctorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  phone: phoneSchema,
  specialization: z.string().trim().min(2).max(100),
  qualifications: z.string().trim().min(2).max(200),
  experienceYears: z.coerce.number().int().min(0).max(70),
  consultationFee: z.coerce.number().min(0).max(100000),
  bio: z.string().trim().min(10).max(1000),
  timings: timingsSchema,
  isAvailable: z.boolean().optional(),
});

export const updateDoctorSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: phoneSchema.optional(),
    specialization: z.string().trim().min(2).max(100).optional(),
    qualifications: z.string().trim().min(2).max(200).optional(),
    experienceYears: z.coerce.number().int().min(0).max(70).optional(),
    consultationFee: z.coerce.number().min(0).max(100000).optional(),
    bio: z.string().trim().min(10).max(1000).optional(),
    timings: timingsSchema.optional(),
    isAvailable: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const createPatientSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  phone: phoneSchema,
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.string().trim().min(1).max(30).optional(),
  bloodGroup: z
    .enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .optional(),
  address: z.string().trim().max(300).optional(),
  allergies: z.string().trim().max(300).optional(),
  emergencyContact: z.string().trim().max(120).optional(),
});

export const updatePatientSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: phoneSchema.optional(),
    age: z.coerce.number().int().min(0).max(130).optional(),
    gender: z.string().trim().min(1).max(30).optional(),
    bloodGroup: z
      .enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
      .optional(),
    address: z.string().trim().max(300).optional(),
    allergies: z.string().trim().max(300).optional(),
    emergencyContact: z.string().trim().max(120).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const toggleActiveSchema = z.object({
  isActive: z.boolean(),
});

export const globalSearchQuerySchema = z.object({
  q: z.string().trim().optional(),
  search: z.string().trim().optional(),
});

const optionalDateSchema = z
  .string()
  .trim()
  .refine((val) => parseDateYMDToUTCDate(val) !== null, {
    message: 'Date must be YYYY-MM-DD.',
  })
  .optional();

export const exportQuerySchema = z.object({
  status: z.string().trim().optional(),
  from: optionalDateSchema,
  to: optionalDateSchema,
});
