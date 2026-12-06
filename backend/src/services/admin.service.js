import bcrypt from 'bcrypt';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginatedResponse, parsePagination } from '../utils/pagination.js';
import {
  dbDateToYMD,
  dbTimeToHHMM,
  parseDateYMDToUTCDate,
} from '../utils/slots.js';

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return `${lines.join('\r\n')}\r\n`;
}

function formatAdminDoctor(doc) {
  return {
    id: doc.id,
    userId: doc.userId,
    name: doc.user.name,
    email: doc.user.email,
    phone: doc.user.phone,
    specialization: doc.specialization,
    qualifications: doc.qualifications,
    experienceYears: doc.experienceYears,
    consultationFee: Number(doc.consultationFee),
    rating: Number(doc.rating),
    bio: doc.bio,
    timings: doc.timings,
    isAvailable: doc.isAvailable,
    isActive: doc.isActive && doc.user.isActive,
    createdAt: doc.createdAt,
  };
}

function formatAdminPatient(pat) {
  return {
    id: pat.id,
    userId: pat.userId,
    name: pat.user.name,
    email: pat.user.email,
    phone: pat.user.phone,
    age: pat.age,
    gender: pat.gender,
    bloodGroup: pat.bloodGroup,
    address: pat.address,
    allergies: pat.allergies,
    emergencyContact: pat.emergencyContact,
    isActive: pat.user.isActive,
    createdAt: pat.createdAt,
  };
}

const DOCTOR_USER_SELECT = {
  id: true,
  userId: true,
  specialization: true,
  qualifications: true,
  experienceYears: true,
  consultationFee: true,
  rating: true,
  bio: true,
  timings: true,
  isAvailable: true,
  isActive: true,
  createdAt: true,
  user: { select: { name: true, email: true, phone: true, isActive: true } },
};

const PATIENT_USER_SELECT = {
  id: true,
  userId: true,
  age: true,
  gender: true,
  bloodGroup: true,
  address: true,
  allergies: true,
  emergencyContact: true,
  createdAt: true,
  user: { select: { name: true, email: true, phone: true, isActive: true } },
};

export const adminService = {
  async listDoctors(query) {
    const { page, limit, skip, search } = parsePagination(query);
    const where = {};

    if (query.isActive === 'true') {
      where.isActive = true;
      where.user = { isActive: true };
    } else if (query.isActive === 'false') {
      where.OR = [{ isActive: false }, { user: { isActive: false } }];
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { user: { name: { contains: search, mode: 'insensitive' } } },
            { user: { email: { contains: search, mode: 'insensitive' } } },
            { specialization: { contains: search, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const [total, rows] = await Promise.all([
      prisma.doctor.count({ where }),
      prisma.doctor.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: DOCTOR_USER_SELECT,
      }),
    ]);

    return buildPaginatedResponse({
      items: rows.map(formatAdminDoctor),
      total,
      page,
      limit,
    });
  },

  async createDoctor(payload) {
    const existing = await prisma.user.findUnique({
      where: { email: payload.email },
      select: { id: true },
    });

    if (existing) {
      throw AppError.conflict('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: payload.name,
          email: payload.email,
          passwordHash,
          phone: payload.phone,
          role: 'DOCTOR',
          isActive: true,
        },
      });

      return tx.doctor.create({
        data: {
          userId: user.id,
          specialization: payload.specialization,
          qualifications: payload.qualifications,
          experienceYears: payload.experienceYears,
          consultationFee: payload.consultationFee.toFixed(2),
          bio: payload.bio,
          timings: payload.timings,
          isAvailable: payload.isAvailable ?? true,
          isActive: true,
        },
        select: DOCTOR_USER_SELECT,
      });
    });

    return { doctor: formatAdminDoctor(created) };
  },

  async updateDoctor(doctorId, payload) {
    const existing = await prisma.doctor.findUnique({
      where: { id: doctorId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw AppError.notFound('Doctor not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const userData = {};
      if (payload.name !== undefined) userData.name = payload.name;
      if (payload.phone !== undefined) userData.phone = payload.phone;
      if (payload.isActive !== undefined) userData.isActive = payload.isActive;

      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: existing.userId }, data: userData });
      }

      const doctorData = {};
      if (payload.specialization !== undefined) {
        doctorData.specialization = payload.specialization;
      }
      if (payload.qualifications !== undefined) {
        doctorData.qualifications = payload.qualifications;
      }
      if (payload.experienceYears !== undefined) {
        doctorData.experienceYears = payload.experienceYears;
      }
      if (payload.consultationFee !== undefined) {
        doctorData.consultationFee = payload.consultationFee.toFixed(2);
      }
      if (payload.bio !== undefined) doctorData.bio = payload.bio;
      if (payload.timings !== undefined) doctorData.timings = payload.timings;
      if (payload.isAvailable !== undefined) doctorData.isAvailable = payload.isAvailable;
      if (payload.isActive !== undefined) doctorData.isActive = payload.isActive;

      return tx.doctor.update({
        where: { id: existing.id },
        data: doctorData,
        select: DOCTOR_USER_SELECT,
      });
    });

    return { doctor: formatAdminDoctor(updated) };
  },

  async setDoctorStatus(doctorId, isActive) {
    const existing = await prisma.doctor.findUnique({
      where: { id: doctorId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw AppError.notFound('Doctor not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existing.userId },
        data: { isActive },
      });

      return tx.doctor.update({
        where: { id: existing.id },
        data: {
          isActive,
          ...(isActive ? {} : { isAvailable: false }),
        },
        select: DOCTOR_USER_SELECT,
      });
    });

    return { doctor: formatAdminDoctor(updated) };
  },

  async listPatients(query) {
    const { page, limit, skip, search } = parsePagination(query);
    const where = {};

    if (query.isActive === 'true') {
      where.user = { isActive: true };
    } else if (query.isActive === 'false') {
      where.user = { isActive: false };
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { user: { name: { contains: search, mode: 'insensitive' } } },
            { user: { email: { contains: search, mode: 'insensitive' } } },
            { user: { phone: { contains: search, mode: 'insensitive' } } },
            { bloodGroup: { contains: search, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const [total, rows] = await Promise.all([
      prisma.patient.count({ where }),
      prisma.patient.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: PATIENT_USER_SELECT,
      }),
    ]);

    return buildPaginatedResponse({
      items: rows.map(formatAdminPatient),
      total,
      page,
      limit,
    });
  },

  async createPatient(payload) {
    const existing = await prisma.user.findUnique({
      where: { email: payload.email },
      select: { id: true },
    });

    if (existing) {
      throw AppError.conflict('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: payload.name,
          email: payload.email,
          passwordHash,
          phone: payload.phone,
          role: 'PATIENT',
          isActive: true,
        },
      });

      return tx.patient.create({
        data: {
          userId: user.id,
          age: payload.age ?? null,
          gender: payload.gender ?? null,
          bloodGroup: payload.bloodGroup ?? null,
          address: payload.address ?? null,
          allergies: payload.allergies ?? null,
          emergencyContact: payload.emergencyContact ?? null,
        },
        select: PATIENT_USER_SELECT,
      });
    });

    return { patient: formatAdminPatient(created) };
  },

  async updatePatient(patientId, payload) {
    const existing = await prisma.patient.findUnique({
      where: { id: patientId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw AppError.notFound('Patient not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const userData = {};
      if (payload.name !== undefined) userData.name = payload.name;
      if (payload.phone !== undefined) userData.phone = payload.phone;
      if (payload.isActive !== undefined) userData.isActive = payload.isActive;

      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: existing.userId }, data: userData });
      }

      const patientData = {};
      if (payload.age !== undefined) patientData.age = payload.age;
      if (payload.gender !== undefined) patientData.gender = payload.gender;
      if (payload.bloodGroup !== undefined) patientData.bloodGroup = payload.bloodGroup;
      if (payload.address !== undefined) patientData.address = payload.address;
      if (payload.allergies !== undefined) patientData.allergies = payload.allergies;
      if (payload.emergencyContact !== undefined) {
        patientData.emergencyContact = payload.emergencyContact;
      }

      return tx.patient.update({
        where: { id: existing.id },
        data: patientData,
        select: PATIENT_USER_SELECT,
      });
    });

    return { patient: formatAdminPatient(updated) };
  },

  async setPatientStatus(patientId, isActive) {
    const existing = await prisma.patient.findUnique({
      where: { id: patientId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw AppError.notFound('Patient not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existing.userId },
        data: { isActive },
      });

      return tx.patient.findUnique({
        where: { id: existing.id },
        select: PATIENT_USER_SELECT,
      });
    });

    return { patient: formatAdminPatient(updated) };
  },

  async globalSearch(rawQuery) {
    const term = (rawQuery || '').trim();
    if (!term) {
      return { query: '', appointments: [], prescriptions: [], orders: [] };
    }

    const [appointments, prescriptions, orders] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          OR: [
            { reason: { contains: term, mode: 'insensitive' } },
            { doctor: { user: { name: { contains: term, mode: 'insensitive' } } } },
            { doctor: { specialization: { contains: term, mode: 'insensitive' } } },
            { patient: { user: { name: { contains: term, mode: 'insensitive' } } } },
          ],
        },
        orderBy: [{ appointmentDate: 'desc' }, { slotTime: 'desc' }],
        take: 10,
        include: {
          doctor: {
            select: { specialization: true, user: { select: { name: true } } },
          },
          patient: { select: { user: { select: { name: true } } } },
        },
      }),
      prisma.prescription.findMany({
        where: {
          OR: [
            { notes: { contains: term, mode: 'insensitive' } },
            { doctor: { user: { name: { contains: term, mode: 'insensitive' } } } },
            { patient: { user: { name: { contains: term, mode: 'insensitive' } } } },
            {
              items: {
                some: { medicine: { name: { contains: term, mode: 'insensitive' } } },
              },
            },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          doctor: { select: { user: { select: { name: true } } } },
          patient: { select: { user: { select: { name: true } } } },
          items: { include: { medicine: { select: { name: true } } } },
        },
      }),
      prisma.order.findMany({
        where: {
          OR: [
            { patient: { user: { name: { contains: term, mode: 'insensitive' } } } },
            {
              items: {
                some: { medicine: { name: { contains: term, mode: 'insensitive' } } },
              },
            },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          patient: { select: { user: { select: { name: true } } } },
          items: { include: { medicine: { select: { name: true } } } },
        },
      }),
    ]);

    return {
      query: term,
      appointments: appointments.map((a) => ({
        id: a.id,
        appointmentDate: dbDateToYMD(a.appointmentDate),
        slotTime: dbTimeToHHMM(a.slotTime),
        status: a.status,
        reason: a.reason,
        doctorName: a.doctor.user.name,
        specialization: a.doctor.specialization,
        patientName: a.patient.user.name,
      })),
      prescriptions: prescriptions.map((rx) => ({
        id: rx.id,
        prescriptionCode: `RX-${rx.id.slice(0, 8).toUpperCase()}`,
        doctorName: rx.doctor.user.name,
        patientName: rx.patient.user.name,
        notes: rx.notes || '',
        medicines: rx.items.map((i) => i.medicine.name),
        createdAt: rx.createdAt,
      })),
      orders: orders.map((o) => ({
        id: o.id,
        orderCode: `ORD-${o.id.slice(0, 8).toUpperCase()}`,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        patientName: o.patient.user.name,
        items: o.items.map((i) => `${i.medicine.name} x${i.qty}`),
        createdAt: o.createdAt,
      })),
    };
  },

  async exportAppointmentsCsv({ status, from, to }) {
    const where = {};
    if (status) where.status = status;
    if (from || to) {
      where.appointmentDate = {};
      if (from) where.appointmentDate.gte = parseDateYMDToUTCDate(from);
      if (to) where.appointmentDate.lte = parseDateYMDToUTCDate(to);
    }

    const rows = await prisma.appointment.findMany({
      where,
      orderBy: [{ appointmentDate: 'desc' }, { slotTime: 'asc' }],
      include: {
        patient: { select: { user: { select: { name: true, email: true } } } },
        doctor: {
          select: {
            specialization: true,
            consultationFee: true,
            user: { select: { name: true } },
          },
        },
      },
    });

    const headers = [
      'Appointment ID',
      'Date',
      'Slot',
      'Status',
      'Patient Name',
      'Patient Email',
      'Doctor Name',
      'Specialization',
      'Consultation Fee (INR)',
      'Reason',
      'Created At',
    ];

    const csvRows = rows.map((a) => [
      a.id,
      dbDateToYMD(a.appointmentDate),
      dbTimeToHHMM(a.slotTime),
      a.status,
      a.patient.user.name,
      a.patient.user.email,
      a.doctor.user.name,
      a.doctor.specialization,
      Number(a.doctor.consultationFee).toFixed(2),
      a.reason,
      a.createdAt.toISOString(),
    ]);

    return buildCsv(headers, csvRows);
  },

  async exportOrdersCsv({ status, from, to }) {
    const where = {};
    if (status) where.status = status;
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = parseDateYMDToUTCDate(from);
      if (to) {
        const end = parseDateYMDToUTCDate(to);
        end.setUTCHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const rows = await prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        patient: { select: { user: { select: { name: true, email: true } } } },
        items: { include: { medicine: { select: { name: true } } } },
      },
    });

    const headers = [
      'Order ID',
      'Status',
      'Patient Name',
      'Patient Email',
      'Items',
      'Total Amount (INR)',
      'Prescription ID',
      'Created At',
    ];

    const csvRows = rows.map((o) => [
      o.id,
      o.status,
      o.patient.user.name,
      o.patient.user.email,
      o.items.map((i) => `${i.medicine.name} x${i.qty}`).join('; '),
      Number(o.totalAmount).toFixed(2),
      o.prescriptionId || '',
      o.createdAt.toISOString(),
    ]);

    return buildCsv(headers, csvRows);
  },
};
