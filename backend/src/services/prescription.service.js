import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginatedResponse, parsePagination } from '../utils/pagination.js';
import { dbDateToYMD, dbTimeToHHMM, formatDateYMD } from '../utils/slots.js';

const PRESCRIPTION_INCLUDE = {
  appointment: {
    select: {
      id: true,
      appointmentDate: true,
      slotTime: true,
      reason: true,
      status: true,
    },
  },
  doctor: {
    select: {
      id: true,
      userId: true,
      specialization: true,
      qualifications: true,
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
      address: true,
      user: { select: { name: true, email: true, phone: true } },
    },
  },
  items: {
    include: {
      medicine: {
        select: {
          id: true,
          name: true,
          category: true,
          price: true,
          stock: true,
          expiryDate: true,
          isActive: true,
        },
      },
    },
  },
};

function formatPrescription(rx) {
  const todayYMD = formatDateYMD(new Date());
  let estimatedTotal = 0;

  const items = rx.items.map((item) => {
    const unitPrice = Number(item.medicine.price);
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
    estimatedTotal += lineTotal;
    const expiryYMD = dbDateToYMD(item.medicine.expiryDate);

    return {
      id: item.id,
      medicineId: item.medicineId,
      medicineName: item.medicine.name,
      category: item.medicine.category,
      dose: item.dose,
      frequency: item.frequency,
      duration: item.duration,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      stock: item.medicine.stock,
      isActive: item.medicine.isActive,
      expired: expiryYMD < todayYMD,
    };
  });

  return {
    id: rx.id,
    prescriptionCode: `RX-${rx.id.slice(0, 8).toUpperCase()}`,
    appointmentId: rx.appointmentId,
    issuedAt: rx.createdAt,
    notes: rx.notes || '',
    appointment: {
      id: rx.appointment.id,
      appointmentDate: dbDateToYMD(rx.appointment.appointmentDate),
      slotTime: dbTimeToHHMM(rx.appointment.slotTime),
      reason: rx.appointment.reason,
      status: rx.appointment.status,
    },
    doctor: {
      id: rx.doctor.id,
      name: rx.doctor.user.name,
      specialization: rx.doctor.specialization,
      qualifications: rx.doctor.qualifications,
      phone: rx.doctor.user.phone,
      email: rx.doctor.user.email,
    },
    patient: {
      id: rx.patient.id,
      name: rx.patient.user.name,
      age: rx.patient.age,
      gender: rx.patient.gender,
      bloodGroup: rx.patient.bloodGroup,
      allergies: rx.patient.allergies,
      phone: rx.patient.user.phone,
      address: rx.patient.address,
    },
    items,
    estimatedTotal: Number(estimatedTotal.toFixed(2)),
    printable: {
      clinicName: 'MediCare Hospital & Pharmacy',
      clinicSubtitle: 'Outpatient Clinical Prescription',
      referenceCode: `RX-${rx.id.slice(0, 8).toUpperCase()}`,
      issuedDate: dbDateToYMD(rx.createdAt),
    },
  };
}

async function assertActiveMedicines(tx, items) {
  const medicineIds = Array.from(new Set(items.map((item) => item.medicineId)));
  const found = await tx.medicine.findMany({
    where: {
      id: { in: medicineIds },
      isActive: true,
    },
    select: { id: true },
  });

  if (found.length !== medicineIds.length) {
    throw AppError.badRequest(
      'One or more selected medicines do not exist or are inactive.'
    );
  }
}

export const prescriptionService = {
  async createPrescription(userId, { appointmentId, notes, items }) {
    const doctor = await prisma.doctor.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });

    if (!doctor || !doctor.isActive) {
      throw AppError.notFound('Doctor profile not found.');
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { prescription: { select: { id: true } } },
    });

    if (!appointment) {
      throw AppError.notFound('Appointment not found.');
    }

    if (appointment.doctorId !== doctor.id) {
      throw AppError.forbidden(
        'You can only issue prescriptions for your own appointments.'
      );
    }

    if (appointment.status !== 'COMPLETED') {
      throw AppError.badRequest(
        'Prescriptions can only be issued for COMPLETED appointments.'
      );
    }

    if (appointment.prescription) {
      throw AppError.conflict('A prescription already exists for this appointment.');
    }

    const created = await prisma.$transaction(async (tx) => {
      await assertActiveMedicines(tx, items);

      return tx.prescription.create({
        data: {
          appointmentId: appointment.id,
          doctorId: doctor.id,
          patientId: appointment.patientId,
          notes: notes || null,
          items: {
            create: items.map((item) => ({
              medicineId: item.medicineId,
              dose: item.dose,
              frequency: item.frequency,
              duration: item.duration,
              quantity: item.quantity,
            })),
          },
        },
        include: PRESCRIPTION_INCLUDE,
      });
    });

    return { prescription: formatPrescription(created) };
  },

  async updatePrescription(userId, prescriptionId, { notes, items }) {
    const doctor = await prisma.doctor.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });

    if (!doctor || !doctor.isActive) {
      throw AppError.notFound('Doctor profile not found.');
    }

    const existing = await prisma.prescription.findUnique({
      where: { id: prescriptionId },
      select: { id: true, doctorId: true },
    });

    if (!existing) {
      throw AppError.notFound('Prescription not found.');
    }

    if (existing.doctorId !== doctor.id) {
      throw AppError.forbidden('You can only edit prescriptions you issued.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (items) {
        await assertActiveMedicines(tx, items);
        await tx.prescriptionItem.deleteMany({
          where: { prescriptionId: existing.id },
        });
      }

      return tx.prescription.update({
        where: { id: existing.id },
        data: {
          ...(notes !== undefined ? { notes: notes || null } : {}),
          ...(items
            ? {
                items: {
                  create: items.map((item) => ({
                    medicineId: item.medicineId,
                    dose: item.dose,
                    frequency: item.frequency,
                    duration: item.duration,
                    quantity: item.quantity,
                  })),
                },
              }
            : {}),
        },
        include: PRESCRIPTION_INCLUDE,
      });
    });

    return { prescription: formatPrescription(updated) };
  },

  async listPrescriptions(user, query) {
    const { page, limit, skip, search } = parsePagination(query);
    const where = {};

    if (user.role === 'PATIENT') {
      where.patient = { userId: user.id };
    } else if (user.role === 'DOCTOR') {
      where.doctor = { userId: user.id };
    }

    if (search) {
      where.OR = [
        { notes: { contains: search, mode: 'insensitive' } },
        { doctor: { user: { name: { contains: search, mode: 'insensitive' } } } },
        { doctor: { specialization: { contains: search, mode: 'insensitive' } } },
        { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
        {
          items: {
            some: { medicine: { name: { contains: search, mode: 'insensitive' } } },
          },
        },
      ];
    }

    const [total, records] = await Promise.all([
      prisma.prescription.count({ where }),
      prisma.prescription.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: PRESCRIPTION_INCLUDE,
      }),
    ]);

    return buildPaginatedResponse({
      items: records.map(formatPrescription),
      total,
      page,
      limit,
    });
  },

  async getPrescriptionById(user, prescriptionId) {
    const rx = await prisma.prescription.findUnique({
      where: { id: prescriptionId },
      include: PRESCRIPTION_INCLUDE,
    });

    if (!rx) {
      throw AppError.notFound('Prescription not found.');
    }

    if (user.role === 'PATIENT' && rx.patient.userId !== user.id) {
      throw AppError.forbidden('You can only view your own prescriptions.');
    }

    if (user.role === 'DOCTOR' && rx.doctor.userId !== user.id) {
      throw AppError.forbidden('You can only view prescriptions you issued.');
    }

    return { prescription: formatPrescription(rx) };
  },
};
