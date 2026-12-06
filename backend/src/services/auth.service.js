import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

export const USER_PROFILE_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  doctorProfile: {
    select: {
      id: true,
      specialization: true,
      qualifications: true,
      experienceYears: true,
      consultationFee: true,
      rating: true,
      bio: true,
      timings: true,
      isAvailable: true,
      isActive: true,
    },
  },
  patientProfile: {
    select: {
      id: true,
      age: true,
      gender: true,
      bloodGroup: true,
      address: true,
      allergies: true,
      emergencyContact: true,
    },
  },
};

function signUserToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export const authService = {
  async registerPatient({ name, email, password, phone }) {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw AppError.conflict('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Create user and linked patient record atomically; registration is always PATIENT.
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          phone,
          role: 'PATIENT',
          patientProfile: {
            create: {},
          },
        },
        select: USER_PROFILE_SELECT,
      });

      return created;
    });

    const token = signUserToken(user);
    return { token, user };
  },

  async loginUser({ email, password }) {
    const record = await prisma.user.findUnique({
      where: { email },
      select: {
        ...USER_PROFILE_SELECT,
        passwordHash: true,
      },
    });

    if (!record) {
      throw AppError.unauthorized('Invalid email or password.');
    }

    const passwordMatches = await bcrypt.compare(password, record.passwordHash);
    if (!passwordMatches) {
      throw AppError.unauthorized('Invalid email or password.');
    }

    if (!record.isActive) {
      throw AppError.forbidden(
        'Your account has been deactivated. Please contact an administrator.'
      );
    }

    const { passwordHash: _removed, ...user } = record;
    const token = signUserToken(user);
    return { token, user };
  },

  async getCurrentUser(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: USER_PROFILE_SELECT,
    });

    if (!user) {
      throw AppError.notFound('User account not found.');
    }

    return { user };
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      throw AppError.notFound('User account not found.');
    }

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      throw AppError.unauthorized('Current password is incorrect.');
    }

    if (currentPassword === newPassword) {
      throw AppError.badRequest('New password must differ from the current password.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { message: 'Password updated successfully.' };
  },
};
