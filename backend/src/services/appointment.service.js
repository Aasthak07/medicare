import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginatedResponse, parsePagination } from '../utils/pagination.js';
import {
  dbDateToYMD,
  dbTimeToHHMM,
  formatDateYMD,
  generateCandidateSlotTimes,
  parseDateYMDToUTCDate,
  parseTimeHHMMToUTC,
} from '../utils/slots.js';

const APPOINTMENT_INCLUDE = {
  doctor: {
    select: {
      id: true,
      userId: true,
      specialization: true,
      consultationFee: true,
      user: { select: { name: true, email: true, phone: true } },
    },
  },
  patient: {
    select: {
      id: true,
      userId: true,
      age: true,
      gender: true,
      bloodGroup: true,
      allergies: true,
      user: { select: { name: true, email: true, phone: true } },
    },
  },
  prescription: { select: { id: true } },
  review: { select: { id: true, rating: true } },
};

function formatAppointment(appt) {
  return {
    id: appt.id,
    patientId: appt.patientId,
    doctorId: appt.doctorId,
    appointmentDate: dbDateToYMD(appt.appointmentDate),
    slotTime: dbTimeToHHMM(appt.slotTime),
    reason: appt.reason,
    status: appt.status,
    createdAt: appt.createdAt,
    doctor: appt.doctor
      ? {
          id: appt.doctor.id,
          name: appt.doctor.user.name,
          specialization: appt.doctor.specialization,
          consultationFee: Number(appt.doctor.consultationFee),
        }
      : undefined,
    patient: appt.patient
      ? {
          id: appt.patient.id,
          name: appt.patient.user.name,
          phone: appt.patient.user.phone,
          age: appt.patient.age,
          gender: appt.patient.gender,
          bloodGroup: appt.patient.bloodGroup,
          allergies: appt.patient.allergies,
        }
      : undefined,
    prescriptionId: appt.prescription?.id || null,
    reviewId: appt.review?.id || null,
  };
}

function validateDoctorSlotOrThrow(doctor, appointmentDate, slotTime) {
  if (!doctor || !doctor.isActive || !doctor.user?.isActive) {
    throw AppError.notFound('Doctor not found.');
  }

  if (!doctor.isAvailable) {
    throw AppError.badRequest('Doctor is currently unavailable for appointments.');
  }

  const now = new Date();
  const todayYMD = formatDateYMD(now);
  if (appointmentDate < todayYMD) {
    throw AppError.badRequest('Cannot schedule an appointment on a past date.');
  }

  const validSlots = generateCandidateSlotTimes(doctor.timings, appointmentDate, now);
  if (!validSlots.includes(slotTime)) {
    throw AppError.badRequest(
      'Selected slot is unavailable, during break hours, on a weekly off, or already passed.'
    );
  }
}

function assertActorCanAccessAppointment(user, appt) {
  if (user.role === 'ADMIN') return;
  if (user.role === 'PATIENT' && appt.patient.userId === user.id) return;
  if (user.role === 'DOCTOR' && appt.doctor.userId === user.id) return;
  throw AppError.forbidden('You do not have permission to modify this appointment.');
}

async function assertNoPatientConflict(tx, patientId, dateUTC, timeUTC, excludeAppointmentId) {
  const conflict = await tx.appointment.findFirst({
    where: {
      patientId,
      appointmentDate: dateUTC,
      slotTime: timeUTC,
      status: { not: 'CANCELLED' },
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
    },
    select: { id: true },
  });

  if (conflict) {
    throw AppError.conflict(
      'You already have an active appointment at this date and time.'
    );
  }
}

export const appointmentService = {
  async createAppointment(userId, { doctorId, appointmentDate, slotTime, reason }) {
    const [patient, doctor] = await Promise.all([
      prisma.patient.findUnique({
        where: { userId },
        select: { id: true },
      }),
      prisma.doctor.findUnique({
        where: { id: doctorId },
        select: {
          id: true,
          timings: true,
          isAvailable: true,
          isActive: true,
          user: { select: { isActive: true } },
        },
      }),
    ]);

    if (!patient) {
      throw AppError.notFound('Patient profile not found.');
    }

    validateDoctorSlotOrThrow(doctor, appointmentDate, slotTime);

    const dateUTC = parseDateYMDToUTCDate(appointmentDate);
    const timeUTC = parseTimeHHMMToUTC(slotTime);

    try {
      const created = await prisma.$transaction(async (tx) => {
        await assertNoPatientConflict(tx, patient.id, dateUTC, timeUTC);

        return tx.appointment.create({
          data: {
            patientId: patient.id,
            doctorId: doctor.id,
            appointmentDate: dateUTC,
            slotTime: timeUTC,
            reason,
            status: 'CONFIRMED',
          },
          include: APPOINTMENT_INCLUDE,
        });
      });

      return { appointment: formatAppointment(created) };
    } catch (err) {
      if (err.code === 'P2002') {
        throw AppError.conflict('Slot already booked');
      }
      throw err;
    }
  },

  async listAppointments(user, query) {
    const { page, limit, skip, search } = parsePagination(query);
    const { timeframe = 'all', status } = query;

    const where = {};

    if (user.role === 'PATIENT') {
      where.patient = { userId: user.id };
    } else if (user.role === 'DOCTOR') {
      where.doctor = { userId: user.id };
    }

    const todayUTC = parseDateYMDToUTCDate(formatDateYMD(new Date()));

    if (timeframe === 'upcoming') {
      where.appointmentDate = { gte: todayUTC };
      where.status = 'CONFIRMED';
    } else if (timeframe === 'past') {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { appointmentDate: { lt: todayUTC } },
            { status: { in: ['COMPLETED', 'CANCELLED', 'NO_SHOW'] } },
          ],
        },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { reason: { contains: search, mode: 'insensitive' } },
            { doctor: { user: { name: { contains: search, mode: 'insensitive' } } } },
            { doctor: { specialization: { contains: search, mode: 'insensitive' } } },
            { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
          ],
        },
      ];
    }

    const orderBy =
      timeframe === 'upcoming'
        ? [{ appointmentDate: 'asc' }, { slotTime: 'asc' }]
        : [{ appointmentDate: 'desc' }, { slotTime: 'desc' }];

    const [total, appointments] = await Promise.all([
      prisma.appointment.count({ where }),
      prisma.appointment.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: APPOINTMENT_INCLUDE,
      }),
    ]);

    return buildPaginatedResponse({
      items: appointments.map(formatAppointment),
      total,
      page,
      limit,
    });
  },

  async cancelAppointment(user, appointmentId) {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: APPOINTMENT_INCLUDE,
    });

    if (!appt) {
      throw AppError.notFound('Appointment not found.');
    }

    assertActorCanAccessAppointment(user, appt);

    if (appt.status === 'CANCELLED') {
      throw AppError.conflict('Appointment is already cancelled.');
    }

    if (appt.status === 'COMPLETED' || appt.status === 'NO_SHOW') {
      throw AppError.badRequest('Cannot cancel a completed or closed appointment.');
    }

    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: { status: 'CANCELLED' },
      include: APPOINTMENT_INCLUDE,
    });

    return { appointment: formatAppointment(updated) };
  },

  async rescheduleAppointment(user, appointmentId, { appointmentDate, slotTime }) {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        ...APPOINTMENT_INCLUDE,
        doctor: {
          select: {
            id: true,
            userId: true,
            specialization: true,
            consultationFee: true,
            timings: true,
            isAvailable: true,
            isActive: true,
            user: { select: { name: true, email: true, phone: true, isActive: true } },
          },
        },
      },
    });

    if (!appt) {
      throw AppError.notFound('Appointment not found.');
    }

    assertActorCanAccessAppointment(user, appt);

    if (appt.status === 'COMPLETED') {
      throw AppError.badRequest('Completed appointments cannot be rescheduled.');
    }

    if (appt.status !== 'CONFIRMED') {
      throw AppError.badRequest('Only confirmed appointments can be rescheduled.');
    }

    validateDoctorSlotOrThrow(appt.doctor, appointmentDate, slotTime);

    const dateUTC = parseDateYMDToUTCDate(appointmentDate);
    const timeUTC = parseTimeHHMMToUTC(slotTime);

    try {
      const updated = await prisma.$transaction(async (tx) => {
        await assertNoPatientConflict(tx, appt.patientId, dateUTC, timeUTC, appt.id);

        return tx.appointment.update({
          where: { id: appt.id },
          data: {
            appointmentDate: dateUTC,
            slotTime: timeUTC,
          },
          include: APPOINTMENT_INCLUDE,
        });
      });

      return { appointment: formatAppointment(updated) };
    } catch (err) {
      if (err.code === 'P2002') {
        throw AppError.conflict('Slot already booked');
      }
      throw err;
    }
  },

  async updateAppointmentStatus(user, appointmentId, { status }) {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: APPOINTMENT_INCLUDE,
    });

    if (!appt) {
      throw AppError.notFound('Appointment not found.');
    }

    if (user.role === 'DOCTOR' && appt.doctor.userId !== user.id) {
      throw AppError.forbidden('You can only update status for your own appointments.');
    }

    if (appt.status !== 'CONFIRMED') {
      throw AppError.badRequest(
        'Only confirmed appointments can be marked COMPLETED or NO_SHOW.'
      );
    }

    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: { status },
      include: APPOINTMENT_INCLUDE,
    });

    return { appointment: formatAppointment(updated) };
  },

  async getDoctorQueue(userId) {
    const doctor = await prisma.doctor.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!doctor) {
      throw AppError.notFound('Doctor profile not found.');
    }

    const todayYMD = formatDateYMD(new Date());
    const todayUTC = parseDateYMDToUTCDate(todayYMD);

    const appointments = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        appointmentDate: todayUTC,
      },
      orderBy: { slotTime: 'asc' },
      include: APPOINTMENT_INCLUDE,
    });

    return {
      date: todayYMD,
      queue: appointments.map(formatAppointment),
    };
  },
};
