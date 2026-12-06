import { prisma } from '../config/prisma.js';
import { resolveSpecializationsFromSearch } from '../config/symptomMap.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginatedResponse, parsePagination } from '../utils/pagination.js';
import {
  addDaysYMD,
  dbDateToYMD,
  dbTimeToHHMM,
  formatDateYMD,
  generateCandidateSlotTimes,
  parseDateYMDToUTCDate,
} from '../utils/slots.js';

const LOOKAHEAD_DAYS = 14;

async function fetchBookedSlotMap(doctorIds, startYMD, endYMD) {
  const bookedMap = new Map();
  if (doctorIds.length === 0) return bookedMap;

  const startUTC = parseDateYMDToUTCDate(startYMD);
  const endUTC = parseDateYMDToUTCDate(endYMD);

  const appointments = await prisma.appointment.findMany({
    where: {
      doctorId: { in: doctorIds },
      appointmentDate: { gte: startUTC, lte: endUTC },
      status: { not: 'CANCELLED' },
    },
    select: {
      doctorId: true,
      appointmentDate: true,
      slotTime: true,
    },
  });

  for (const appt of appointments) {
    const key = `${dbDateToYMD(appt.appointmentDate)}|${dbTimeToHHMM(appt.slotTime)}`;
    if (!bookedMap.has(appt.doctorId)) {
      bookedMap.set(appt.doctorId, new Set());
    }
    bookedMap.get(appt.doctorId).add(key);
  }

  return bookedMap;
}

function hasAvailableSlotOnDate(doctor, bookedSet, targetYMD, now) {
  if (!doctor.isAvailable || !doctor.isActive) return false;
  const candidates = generateCandidateSlotTimes(doctor.timings, targetYMD, now);
  return candidates.some((time) => !bookedSet.has(`${targetYMD}|${time}`));
}

function findNextAvailableSlot(doctor, bookedSet, now, lookaheadDays = LOOKAHEAD_DAYS) {
  if (!doctor.isAvailable || !doctor.isActive) return null;
  const todayYMD = formatDateYMD(now);

  for (let offset = 0; offset < lookaheadDays; offset += 1) {
    const targetYMD = addDaysYMD(todayYMD, offset);
    const candidates = generateCandidateSlotTimes(doctor.timings, targetYMD, now);
    for (const time of candidates) {
      if (!bookedSet.has(`${targetYMD}|${time}`)) {
        return { date: targetYMD, time };
      }
    }
  }

  return null;
}

function buildDoctorOrderBy(sort) {
  if (sort === 'fees_asc') {
    return [{ consultationFee: 'asc' }, { rating: 'desc' }];
  }
  if (sort === 'experience') {
    return [{ experienceYears: 'desc' }, { rating: 'desc' }];
  }
  return [{ rating: 'desc' }, { experienceYears: 'desc' }];
}

function formatDoctorListItem(doc, nextAvailableSlot) {
  return {
    id: doc.id,
    userId: doc.userId,
    name: doc.user.name,
    email: doc.user.email,
    specialization: doc.specialization,
    qualifications: doc.qualifications,
    experienceYears: doc.experienceYears,
    consultationFee: Number(doc.consultationFee),
    rating: Number(doc.rating),
    bio: doc.bio,
    timings: doc.timings,
    isAvailable: doc.isAvailable,
    nextAvailableSlot,
  };
}

export const doctorService = {
  async listSpecializations() {
    const rows = await prisma.doctor.findMany({
      where: {
        isActive: true,
        isAvailable: true,
        user: { isActive: true },
      },
      distinct: ['specialization'],
      select: { specialization: true },
      orderBy: { specialization: 'asc' },
    });

    return {
      specializations: rows.map((r) => r.specialization),
    };
  },

  async listDoctors(query) {
    const { page, limit, skip, search } = parsePagination(query);
    const {
      specialization,
      minExperience,
      minRating,
      minFee,
      maxFee,
      availability,
      sort,
    } = query;

    const where = {
      isActive: true,
      isAvailable: true,
      user: { isActive: true },
    };

    if (specialization) {
      where.specialization = { contains: specialization, mode: 'insensitive' };
    }

    if (minExperience !== undefined) {
      where.experienceYears = { gte: minExperience };
    }

    if (minRating !== undefined) {
      where.rating = { gte: minRating };
    }

    if (minFee !== undefined || maxFee !== undefined) {
      where.consultationFee = {};
      if (minFee !== undefined) where.consultationFee.gte = minFee;
      if (maxFee !== undefined) where.consultationFee.lte = maxFee;
    }

    if (search) {
      const symptomSpecializations = resolveSpecializationsFromSearch(search);
      const orConditions = [
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { specialization: { contains: search, mode: 'insensitive' } },
      ];
      if (symptomSpecializations.length > 0) {
        orConditions.push({ specialization: { in: symptomSpecializations } });
      }
      where.AND = [{ OR: orConditions }];
    }

    const orderBy = buildDoctorOrderBy(sort);
    const doctorSelect = {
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
      user: {
        select: { name: true, email: true },
      },
    };

    const now = new Date();
    const todayYMD = formatDateYMD(now);
    const horizonYMD = addDaysYMD(todayYMD, LOOKAHEAD_DAYS - 1);

    // When filtering by live slot availability (today/tomorrow), evaluate slots before slicing pagination.
    if (availability) {
      const targetYMD = availability === 'tomorrow' ? addDaysYMD(todayYMD, 1) : todayYMD;
      const candidates = await prisma.doctor.findMany({
        where,
        orderBy,
        select: doctorSelect,
      });

      const bookedMap = await fetchBookedSlotMap(
        candidates.map((d) => d.id),
        todayYMD,
        horizonYMD
      );

      const availableDoctors = candidates.filter((doc) =>
        hasAvailableSlotOnDate(doc, bookedMap.get(doc.id) || new Set(), targetYMD, now)
      );

      const total = availableDoctors.length;
      const pageDocs = availableDoctors.slice(skip, skip + limit);
      const items = pageDocs.map((doc) =>
        formatDoctorListItem(
          doc,
          findNextAvailableSlot(doc, bookedMap.get(doc.id) || new Set(), now)
        )
      );

      return buildPaginatedResponse({ items, total, page, limit });
    }

    const [total, doctors] = await Promise.all([
      prisma.doctor.count({ where }),
      prisma.doctor.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: doctorSelect,
      }),
    ]);

    const bookedMap = await fetchBookedSlotMap(
      doctors.map((d) => d.id),
      todayYMD,
      horizonYMD
    );

    const items = doctors.map((doc) =>
      formatDoctorListItem(
        doc,
        findNextAvailableSlot(doc, bookedMap.get(doc.id) || new Set(), now)
      )
    );

    return buildPaginatedResponse({ items, total, page, limit });
  },

  async getDoctorById(doctorId) {
    const doc = await prisma.doctor.findFirst({
      where: {
        id: doctorId,
        isActive: true,
        user: { isActive: true },
      },
      select: {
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
        user: {
          select: { name: true, email: true, phone: true },
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            patient: {
              select: {
                user: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!doc) {
      throw AppError.notFound('Doctor not found.');
    }

    const now = new Date();
    const todayYMD = formatDateYMD(now);
    const horizonYMD = addDaysYMD(todayYMD, LOOKAHEAD_DAYS - 1);
    const bookedMap = await fetchBookedSlotMap([doc.id], todayYMD, horizonYMD);
    const nextAvailableSlot = findNextAvailableSlot(
      doc,
      bookedMap.get(doc.id) || new Set(),
      now
    );

    return {
      doctor: {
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
        nextAvailableSlot,
        reviews: doc.reviews.map((rev) => ({
          id: rev.id,
          rating: rev.rating,
          comment: rev.comment,
          createdAt: rev.createdAt,
          patientName: rev.patient.user.name,
        })),
      },
    };
  },

  async getDoctorSlots(doctorId, dateYMD) {
    const doctor = await prisma.doctor.findFirst({
      where: {
        id: doctorId,
        isActive: true,
        user: { isActive: true },
      },
      select: {
        id: true,
        timings: true,
        isAvailable: true,
        isActive: true,
      },
    });

    if (!doctor) {
      throw AppError.notFound('Doctor not found.');
    }

    if (!doctor.isAvailable) {
      return { doctorId: doctor.id, date: dateYMD, slots: [] };
    }

    const candidateTimes = generateCandidateSlotTimes(doctor.timings, dateYMD, new Date());
    if (candidateTimes.length === 0) {
      return { doctorId: doctor.id, date: dateYMD, slots: [] };
    }

    const dateUTC = parseDateYMDToUTCDate(dateYMD);
    const existingBookings = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        appointmentDate: dateUTC,
        status: { not: 'CANCELLED' },
      },
      select: { slotTime: true },
    });

    const bookedSet = new Set(existingBookings.map((b) => dbTimeToHHMM(b.slotTime)));

    return {
      doctorId: doctor.id,
      date: dateYMD,
      slots: candidateTimes.map((time) => ({
        time,
        available: !bookedSet.has(time),
      })),
    };
  },
};
