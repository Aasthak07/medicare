import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { USER_PROFILE_SELECT } from './auth.service.js';

const PATIENT_FIELDS = [
  'age',
  'gender',
  'bloodGroup',
  'address',
  'allergies',
  'emergencyContact',
];

const DOCTOR_FIELDS = [
  'specialization',
  'qualifications',
  'experienceYears',
  'consultationFee',
  'bio',
  'timings',
  'isAvailable',
];

function pickDefined(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

export const profileService = {
  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: USER_PROFILE_SELECT,
    });

    if (!user) {
      throw AppError.notFound('Profile not found.');
    }

    return { user };
  },

  async updateProfile(userId, role, payload) {
    const userUpdates = pickDefined(payload, ['name', 'phone']);
    const patientUpdates = pickDefined(payload, PATIENT_FIELDS);
    const doctorUpdates = pickDefined(payload, DOCTOR_FIELDS);

    const hasPatientFields = Object.keys(patientUpdates).length > 0;
    const hasDoctorFields = Object.keys(doctorUpdates).length > 0;

    if (hasPatientFields && role !== 'PATIENT') {
      throw AppError.forbidden('Only patient accounts can update patient health fields.');
    }

    if (hasDoctorFields && role !== 'DOCTOR') {
      throw AppError.forbidden('Only doctor accounts can update doctor practice fields.');
    }

    if (doctorUpdates.consultationFee !== undefined) {
      doctorUpdates.consultationFee = doctorUpdates.consultationFee.toFixed(2);
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      if (Object.keys(userUpdates).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: userUpdates,
        });
      }

      if (role === 'PATIENT' && hasPatientFields) {
        await tx.patient.upsert({
          where: { userId },
          update: patientUpdates,
          create: { userId, ...patientUpdates },
        });
      }

      if (role === 'DOCTOR' && hasDoctorFields) {
        const existingDoctor = await tx.doctor.findUnique({
          where: { userId },
          select: { id: true },
        });

        if (!existingDoctor) {
          throw AppError.notFound('Doctor profile not found.');
        }

        await tx.doctor.update({
          where: { userId },
          data: doctorUpdates,
        });
      }

      return tx.user.findUnique({
        where: { id: userId },
        select: USER_PROFILE_SELECT,
      });
    });

    return { user: updatedUser };
  },
};
