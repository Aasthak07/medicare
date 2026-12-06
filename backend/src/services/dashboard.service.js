import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import {
  addDaysYMD,
  dbDateToYMD,
  dbTimeToHHMM,
  formatDateYMD,
  parseDateYMDToUTCDate,
} from '../utils/slots.js';

export const dashboardService = {
  async getPatientDashboard(userId) {
    const patient = await prisma.patient.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!patient) {
      throw AppError.notFound('Patient profile not found.');
    }

    const now = new Date();
    const todayYMD = formatDateYMD(now);
    const todayUTC = parseDateYMDToUTCDate(todayYMD);
    const monthStartUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));

    const [
      upcomingAppointments,
      activePrescriptions,
      labReportsReady,
      monthSpendAgg,
      nextAppointmentRow,
      recentVisitRows,
    ] = await Promise.all([
      prisma.appointment.count({
        where: {
          patientId: patient.id,
          status: 'CONFIRMED',
          appointmentDate: { gte: todayUTC },
        },
      }),
      prisma.prescription.count({
        where: { patientId: patient.id },
      }),
      prisma.labBooking.count({
        where: {
          patientId: patient.id,
          status: 'REPORT_READY',
        },
      }),
      prisma.order.aggregate({
        where: {
          patientId: patient.id,
          status: { not: 'CANCELLED' },
          createdAt: { gte: monthStartUTC },
        },
        _sum: { totalAmount: true },
      }),
      prisma.appointment.findFirst({
        where: {
          patientId: patient.id,
          status: 'CONFIRMED',
          appointmentDate: { gte: todayUTC },
        },
        orderBy: [{ appointmentDate: 'asc' }, { slotTime: 'asc' }],
        include: {
          doctor: {
            select: {
              id: true,
              specialization: true,
              consultationFee: true,
              user: { select: { name: true } },
            },
          },
        },
      }),
      prisma.appointment.findMany({
        where: {
          patientId: patient.id,
          status: 'COMPLETED',
        },
        orderBy: [{ appointmentDate: 'desc' }, { slotTime: 'desc' }],
        take: 5,
        include: {
          doctor: {
            select: {
              id: true,
              specialization: true,
              user: { select: { name: true } },
            },
          },
          prescription: { select: { id: true } },
          review: { select: { id: true, rating: true } },
        },
      }),
    ]);

    return {
      metrics: {
        upcomingAppointments,
        activePrescriptions,
        labReportsReady,
        medicineSpendThisMonth: Number(monthSpendAgg._sum.totalAmount || 0),
      },
      nextAppointment: nextAppointmentRow
        ? {
            id: nextAppointmentRow.id,
            appointmentDate: dbDateToYMD(nextAppointmentRow.appointmentDate),
            slotTime: dbTimeToHHMM(nextAppointmentRow.slotTime),
            reason: nextAppointmentRow.reason,
            status: nextAppointmentRow.status,
            doctor: {
              id: nextAppointmentRow.doctor.id,
              name: nextAppointmentRow.doctor.user.name,
              specialization: nextAppointmentRow.doctor.specialization,
              consultationFee: Number(nextAppointmentRow.doctor.consultationFee),
            },
          }
        : null,
      recentVisits: recentVisitRows.map((visit) => ({
        id: visit.id,
        appointmentDate: dbDateToYMD(visit.appointmentDate),
        slotTime: dbTimeToHHMM(visit.slotTime),
        reason: visit.reason,
        doctor: {
          id: visit.doctor.id,
          name: visit.doctor.user.name,
          specialization: visit.doctor.specialization,
        },
        prescriptionId: visit.prescription?.id || null,
        reviewId: visit.review?.id || null,
        reviewRating: visit.review?.rating || null,
      })),
    };
  },

  async getDoctorDashboard(userId) {
    const doctor = await prisma.doctor.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!doctor) {
      throw AppError.notFound('Doctor profile not found.');
    }

    const todayYMD = formatDateYMD(new Date());
    const todayUTC = parseDateYMDToUTCDate(todayYMD);

    const todaysAppointments = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        appointmentDate: todayUTC,
      },
      orderBy: { slotTime: 'asc' },
      include: {
        patient: {
          select: {
            id: true,
            age: true,
            gender: true,
            bloodGroup: true,
            allergies: true,
            user: { select: { name: true, phone: true } },
          },
        },
        prescription: { select: { id: true } },
      },
    });

    const activeQueue = todaysAppointments.filter((a) => a.status !== 'CANCELLED');
    const pending = activeQueue.filter((a) => a.status === 'CONFIRMED');
    const completed = activeQueue.filter((a) => a.status === 'COMPLETED');
    const nextRow = pending[0] || null;

    return {
      date: todayYMD,
      metrics: {
        todaysCount: activeQueue.length,
        pending: pending.length,
        completed: completed.length,
      },
      nextPatient: nextRow
        ? {
            appointmentId: nextRow.id,
            slotTime: dbTimeToHHMM(nextRow.slotTime),
            reason: nextRow.reason,
            patient: {
              id: nextRow.patient.id,
              name: nextRow.patient.user.name,
              phone: nextRow.patient.user.phone,
              age: nextRow.patient.age,
              gender: nextRow.patient.gender,
              bloodGroup: nextRow.patient.bloodGroup,
              allergies: nextRow.patient.allergies,
            },
          }
        : null,
      queuePreview: activeQueue.slice(0, 8).map((item) => ({
        id: item.id,
        slotTime: dbTimeToHHMM(item.slotTime),
        status: item.status,
        reason: item.reason,
        patientName: item.patient.user.name,
        prescriptionId: item.prescription?.id || null,
      })),
    };
  },

  async getPharmacistDashboard() {
    const todayYMD = formatDateYMD(new Date());
    const todayUTC = parseDateYMDToUTCDate(todayYMD);
    const thirtyDaysUTC = parseDateYMDToUTCDate(addDaysYMD(todayYMD, 30));

    const [
      lowStockCount,
      pendingOrdersCount,
      expiredCount,
      expiringSoonCount,
      expiringRows,
      lowStockRows,
    ] = await Promise.all([
      prisma.medicine.count({
        where: { isActive: true, stock: { lt: 10 } },
      }),
      prisma.order.count({
        where: { status: 'PENDING' },
      }),
      prisma.medicine.count({
        where: { isActive: true, expiryDate: { lt: todayUTC } },
      }),
      prisma.medicine.count({
        where: {
          isActive: true,
          expiryDate: { gte: todayUTC, lte: thirtyDaysUTC },
        },
      }),
      prisma.medicine.findMany({
        where: {
          isActive: true,
          expiryDate: { lte: thirtyDaysUTC },
        },
        orderBy: { expiryDate: 'asc' },
        take: 10,
      }),
      prisma.medicine.findMany({
        where: { isActive: true, stock: { lt: 10 } },
        orderBy: [{ stock: 'asc' }, { name: 'asc' }],
        take: 10,
      }),
    ]);

    const mapMed = (m) => {
      const expiryDate = dbDateToYMD(m.expiryDate);
      return {
        id: m.id,
        name: m.name,
        category: m.category,
        stock: m.stock,
        price: Number(m.price),
        expiryDate,
        lowStock: m.stock < 10,
        expired: expiryDate < todayYMD,
      };
    };

    return {
      metrics: {
        lowStockCount,
        pendingOrdersCount,
        expiredCount,
        expiringSoonCount,
        expiringOrExpiredCount: expiredCount + expiringSoonCount,
      },
      expiringOrExpiredMedicines: expiringRows.map(mapMed),
      lowStockMedicines: lowStockRows.map(mapMed),
    };
  },

  async getAdminDashboard() {
    const todayYMD = formatDateYMD(new Date());
    const todayUTC = parseDateYMDToUTCDate(todayYMD);
    const sixDaysAgoYMD = addDaysYMD(todayYMD, -6);
    const sixDaysAgoUTC = parseDateYMDToUTCDate(sixDaysAgoYMD);

    const [
      totalPatients,
      totalDoctors,
      todaysAppointments,
      totalAppointments,
      completedAppointmentsForRevenue,
      deliveredOrdersAgg,
      last7DaysRows,
      departmentAppointments,
      latestAppointments,
      lowStockMedicines,
      recentRegistrations,
    ] = await Promise.all([
      prisma.patient.count({
        where: { user: { isActive: true } },
      }),
      prisma.doctor.count({
        where: { isActive: true, user: { isActive: true } },
      }),
      prisma.appointment.count({
        where: {
          appointmentDate: todayUTC,
          status: { not: 'CANCELLED' },
        },
      }),
      prisma.appointment.count(),
      prisma.appointment.findMany({
        where: { status: 'COMPLETED' },
        select: {
          doctor: { select: { consultationFee: true } },
        },
      }),
      prisma.order.aggregate({
        where: { status: 'DELIVERED' },
        _sum: { totalAmount: true },
      }),
      prisma.appointment.findMany({
        where: {
          appointmentDate: { gte: sixDaysAgoUTC, lte: todayUTC },
        },
        select: { appointmentDate: true },
      }),
      prisma.appointment.findMany({
        where: { status: { not: 'CANCELLED' } },
        select: {
          patientId: true,
          doctor: { select: { specialization: true } },
        },
      }),
      prisma.appointment.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          doctor: {
            select: { specialization: true, user: { select: { name: true } } },
          },
          patient: { select: { user: { select: { name: true } } } },
        },
      }),
      prisma.medicine.findMany({
        where: { isActive: true, stock: { lt: 10 } },
        orderBy: [{ stock: 'asc' }, { name: 'asc' }],
        take: 6,
      }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      }),
    ]);

    const consultationRevenue = completedAppointmentsForRevenue.reduce(
      (sum, row) => sum + Number(row.doctor.consultationFee),
      0
    );
    const pharmacyRevenue = Number(deliveredOrdersAgg._sum.totalAmount || 0);
    const totalRevenue = Number((consultationRevenue + pharmacyRevenue).toFixed(2));

    // Zero-filled last 7 days appointments series
    const dayCounts = new Map();
    for (let i = 0; i < 7; i += 1) {
      dayCounts.set(addDaysYMD(sixDaysAgoYMD, i), 0);
    }
    for (const row of last7DaysRows) {
      const ymd = dbDateToYMD(row.appointmentDate);
      if (dayCounts.has(ymd)) {
        dayCounts.set(ymd, dayCounts.get(ymd) + 1);
      }
    }
    const appointmentsLast7Days = Array.from(dayCounts.entries()).map(
      ([date, count]) => ({ date, count })
    );

    // Unique patients per department/specialization
    const deptPatients = new Map();
    for (const row of departmentAppointments) {
      const spec = row.doctor.specialization;
      if (!deptPatients.has(spec)) {
        deptPatients.set(spec, new Set());
      }
      deptPatients.get(spec).add(row.patientId);
    }
    const patientsByDepartment = Array.from(deptPatients.entries())
      .map(([specialization, patientSet]) => ({
        specialization,
        count: patientSet.size,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      metrics: {
        totalPatients,
        totalDoctors,
        todaysAppointments,
        totalAppointments,
        revenue: totalRevenue,
        consultationRevenue: Number(consultationRevenue.toFixed(2)),
        pharmacyRevenue: Number(pharmacyRevenue.toFixed(2)),
      },
      appointmentsLast7Days,
      patientsByDepartment,
      latestAppointments: latestAppointments.map((a) => ({
        id: a.id,
        appointmentDate: dbDateToYMD(a.appointmentDate),
        slotTime: dbTimeToHHMM(a.slotTime),
        status: a.status,
        reason: a.reason,
        patientName: a.patient.user.name,
        doctorName: a.doctor.user.name,
        specialization: a.doctor.specialization,
      })),
      lowStockMedicines: lowStockMedicines.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        stock: m.stock,
        price: Number(m.price),
        expiryDate: dbDateToYMD(m.expiryDate),
        lowStock: m.stock < 10,
        expired: dbDateToYMD(m.expiryDate) < todayYMD,
      })),
      recentRegistrations,
    };
  },
};
