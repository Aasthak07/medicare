import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../config/prisma.js';
import { UPLOADS_DIR } from '../middleware/upload.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginatedResponse, parsePagination } from '../utils/pagination.js';
import { dbDateToYMD, formatDateYMD, parseDateYMDToUTCDate } from '../utils/slots.js';

const LAB_BOOKING_INCLUDE = {
  labTest: {
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      turnaroundHours: true,
    },
  },
  patient: {
    select: {
      id: true,
      userId: true,
      user: { select: { name: true, phone: true } },
    },
  },
  orderedByDoctor: {
    select: {
      id: true,
      userId: true,
      specialization: true,
      user: { select: { name: true } },
    },
  },
};

function formatLabTest(test) {
  return {
    id: test.id,
    name: test.name,
    description: test.description || '',
    price: Number(test.price),
    turnaroundHours: test.turnaroundHours,
  };
}

function formatLabBooking(booking) {
  return {
    id: booking.id,
    bookingCode: `LAB-${booking.id.slice(0, 8).toUpperCase()}`,
    patientId: booking.patientId,
    labTestId: booking.labTestId,
    orderedByDoctorId: booking.orderedByDoctorId,
    bookingDate: dbDateToYMD(booking.bookingDate),
    status: booking.status,
    reportUrl: booking.reportUrl,
    downloadUrl: booking.reportUrl ? `/api/lab-bookings/${booking.id}/report` : null,
    createdAt: booking.createdAt,
    labTest: formatLabTest(booking.labTest),
    patient: booking.patient
      ? {
          id: booking.patient.id,
          name: booking.patient.user.name,
          phone: booking.patient.user.phone,
        }
      : undefined,
    orderedByDoctor: booking.orderedByDoctor
      ? {
          id: booking.orderedByDoctor.id,
          name: booking.orderedByDoctor.user.name,
          specialization: booking.orderedByDoctor.specialization,
        }
      : null,
  };
}

async function cleanupUploadedFile(file) {
  if (file?.path) {
    await fs.unlink(file.path).catch(() => {});
  }
}

export const labService = {
  async listLabTests(query) {
    const { page, limit, skip, search } = parsePagination(query);
    const where = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, tests] = await Promise.all([
      prisma.labTest.count({ where }),
      prisma.labTest.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
    ]);

    return buildPaginatedResponse({
      items: tests.map(formatLabTest),
      total,
      page,
      limit,
    });
  },

  async createLabBooking(user, { labTestId, bookingDate, prescriptionId, patientId }) {
    const todayYMD = formatDateYMD(new Date());
    if (bookingDate < todayYMD) {
      throw AppError.badRequest('Lab booking date cannot be in the past.');
    }

    const labTest = await prisma.labTest.findUnique({
      where: { id: labTestId },
      select: { id: true },
    });

    if (!labTest) {
      throw AppError.notFound('Lab test not found.');
    }

    let resolvedPatientId = null;
    let orderedByDoctorId = null;

    if (user.role === 'PATIENT') {
      const patient = await prisma.patient.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (!patient) {
        throw AppError.notFound('Patient profile not found.');
      }
      resolvedPatientId = patient.id;
    } else if (user.role === 'DOCTOR') {
      const doctor = await prisma.doctor.findUnique({
        where: { userId: user.id },
        select: { id: true, isActive: true },
      });
      if (!doctor || !doctor.isActive) {
        throw AppError.notFound('Doctor profile not found.');
      }
      orderedByDoctorId = doctor.id;

      if (prescriptionId) {
        const rx = await prisma.prescription.findUnique({
          where: { id: prescriptionId },
          select: { id: true, doctorId: true, patientId: true },
        });
        if (!rx) {
          throw AppError.notFound('Referenced prescription not found.');
        }
        if (rx.doctorId !== doctor.id) {
          throw AppError.forbidden(
            'You can only order lab tests from your own prescriptions.'
          );
        }
        resolvedPatientId = rx.patientId;
      } else if (patientId) {
        const patient = await prisma.patient.findUnique({
          where: { id: patientId },
          select: { id: true },
        });
        if (!patient) {
          throw AppError.notFound('Patient not found.');
        }
        resolvedPatientId = patient.id;
      } else {
        throw AppError.badRequest(
          'Doctors must provide prescriptionId or patientId when ordering a lab test.'
        );
      }
    }

    const created = await prisma.labBooking.create({
      data: {
        patientId: resolvedPatientId,
        labTestId: labTest.id,
        orderedByDoctorId,
        bookingDate: parseDateYMDToUTCDate(bookingDate),
        status: 'BOOKED',
      },
      include: LAB_BOOKING_INCLUDE,
    });

    return { booking: formatLabBooking(created) };
  },

  async listLabBookings(user, query) {
    const { page, limit, skip, search } = parsePagination(query);
    const { status } = query;
    const where = {};

    if (user.role === 'PATIENT') {
      where.patient = { userId: user.id };
    } else if (user.role === 'DOCTOR') {
      where.orderedByDoctor = { userId: user.id };
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { labTest: { name: { contains: search, mode: 'insensitive' } } },
        { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
      ];
    }

    const [total, records] = await Promise.all([
      prisma.labBooking.count({ where }),
      prisma.labBooking.findMany({
        where,
        orderBy: [{ bookingDate: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        include: LAB_BOOKING_INCLUDE,
      }),
    ]);

    return buildPaginatedResponse({
      items: records.map(formatLabBooking),
      total,
      page,
      limit,
    });
  },

  async updateLabBookingStatus(bookingId, status, uploadedFile) {
    try {
      const booking = await prisma.labBooking.findUnique({
        where: { id: bookingId },
        select: { id: true, status: true },
      });

      if (!booking) {
        throw AppError.notFound('Lab booking not found.');
      }

      const validTransition =
        (booking.status === 'BOOKED' && status === 'SAMPLE_COLLECTED') ||
        (booking.status === 'SAMPLE_COLLECTED' && status === 'REPORT_READY');

      if (!validTransition) {
        throw AppError.badRequest(
          'Invalid status transition. Allowed flow: BOOKED -> SAMPLE_COLLECTED -> REPORT_READY.'
        );
      }

      if (status === 'REPORT_READY' && !uploadedFile) {
        throw AppError.badRequest(
          'A PDF report file is required when marking status REPORT_READY.'
        );
      }

      if (status === 'SAMPLE_COLLECTED' && uploadedFile) {
        await cleanupUploadedFile(uploadedFile);
      }

      const updated = await prisma.labBooking.update({
        where: { id: booking.id },
        data: {
          status,
          ...(status === 'REPORT_READY'
            ? { reportUrl: `/uploads/${uploadedFile.filename}` }
            : {}),
        },
        include: LAB_BOOKING_INCLUDE,
      });

      return { booking: formatLabBooking(updated) };
    } catch (err) {
      await cleanupUploadedFile(uploadedFile);
      throw err;
    }
  },

  async getLabReportFile(user, bookingId) {
    const booking = await prisma.labBooking.findUnique({
      where: { id: bookingId },
      include: {
        patient: { select: { userId: true } },
        orderedByDoctor: { select: { userId: true } },
      },
    });

    if (!booking) {
      throw AppError.notFound('Lab booking not found.');
    }

    const isAllowed =
      user.role === 'ADMIN' ||
      (user.role === 'PATIENT' && booking.patient.userId === user.id) ||
      (user.role === 'DOCTOR' && booking.orderedByDoctor?.userId === user.id);

    if (!isAllowed) {
      throw AppError.forbidden('You do not have permission to download this lab report.');
    }

    if (booking.status !== 'REPORT_READY' || !booking.reportUrl) {
      throw AppError.notFound('Lab report is not ready yet.');
    }

    const safeFilename = path.basename(booking.reportUrl);
    const fullPath = path.join(UPLOADS_DIR, safeFilename);

    try {
      await fs.access(fullPath);
    } catch {
      throw AppError.notFound('Lab report PDF file not found on server.');
    }

    return { filePath: fullPath, filename: safeFilename };
  },
};
