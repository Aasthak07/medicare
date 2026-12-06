import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginatedResponse, parsePagination } from '../utils/pagination.js';
import { dbDateToYMD, formatDateYMD, parseDateYMDToUTCDate } from '../utils/slots.js';

function formatMedicine(med, todayYMD = formatDateYMD(new Date())) {
  const expiryDate = dbDateToYMD(med.expiryDate);
  return {
    id: med.id,
    name: med.name,
    category: med.category,
    description: med.description || '',
    price: Number(med.price),
    stock: med.stock,
    expiryDate,
    isActive: med.isActive,
    lowStock: med.stock < 10,
    expired: expiryDate < todayYMD,
    createdAt: med.createdAt,
    updatedAt: med.updatedAt,
  };
}

export const medicineService = {
  async listCategories() {
    const rows = await prisma.medicine.findMany({
      where: { isActive: true },
      distinct: ['category'],
      select: { category: true },
      orderBy: { category: 'asc' },
    });

    return { categories: rows.map((r) => r.category) };
  },

  async listMedicines(query) {
    const { page, limit, skip, search } = parsePagination(query);
    const { category, inStockOnly, excludeExpired, lowStockOnly } = query;
    const todayYMD = formatDateYMD(new Date());
    const todayUTC = parseDateYMDToUTCDate(todayYMD);

    const where = { isActive: true };

    if (category) {
      where.category = { equals: category, mode: 'insensitive' };
    }

    if (inStockOnly === 'true') {
      where.stock = { gt: 0 };
    }

    if (lowStockOnly === 'true') {
      where.stock = { ...(where.stock || {}), lt: 10 };
    }

    if (excludeExpired === 'true') {
      where.expiryDate = { gte: todayUTC };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, records] = await Promise.all([
      prisma.medicine.count({ where }),
      prisma.medicine.findMany({
        where,
        orderBy: [{ name: 'asc' }],
        skip,
        take: limit,
      }),
    ]);

    return buildPaginatedResponse({
      items: records.map((m) => formatMedicine(m, todayYMD)),
      total,
      page,
      limit,
    });
  },

  async listLowStockMedicines(query) {
    const { page, limit, skip, search } = parsePagination(query);
    const todayYMD = formatDateYMD(new Date());

    const where = {
      isActive: true,
      stock: { lt: 10 },
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, records] = await Promise.all([
      prisma.medicine.count({ where }),
      prisma.medicine.findMany({
        where,
        orderBy: [{ stock: 'asc' }, { name: 'asc' }],
        skip,
        take: limit,
      }),
    ]);

    return buildPaginatedResponse({
      items: records.map((m) => formatMedicine(m, todayYMD)),
      total,
      page,
      limit,
    });
  },

  async getMedicineById(id) {
    const med = await prisma.medicine.findFirst({
      where: { id, isActive: true },
    });

    if (!med) {
      throw AppError.notFound('Medicine not found.');
    }

    return { medicine: formatMedicine(med) };
  },

  async createMedicine({ name, category, description, price, stock, expiryDate }) {
    const created = await prisma.medicine.create({
      data: {
        name,
        category,
        description: description || null,
        price: price.toFixed(2),
        stock,
        expiryDate: parseDateYMDToUTCDate(expiryDate),
        isActive: true,
      },
    });

    return { medicine: formatMedicine(created) };
  },

  async updateMedicine(id, payload) {
    const existing = await prisma.medicine.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw AppError.notFound('Medicine not found.');
    }

    const data = {};
    if (payload.name !== undefined) data.name = payload.name;
    if (payload.category !== undefined) data.category = payload.category;
    if (payload.description !== undefined) data.description = payload.description || null;
    if (payload.price !== undefined) data.price = payload.price.toFixed(2);
    if (payload.stock !== undefined) data.stock = payload.stock;
    if (payload.expiryDate !== undefined) {
      data.expiryDate = parseDateYMDToUTCDate(payload.expiryDate);
    }
    if (payload.isActive !== undefined) data.isActive = payload.isActive;

    const updated = await prisma.medicine.update({
      where: { id },
      data,
    });

    return { medicine: formatMedicine(updated) };
  },

  async deleteMedicine(id) {
    const existing = await prisma.medicine.findFirst({
      where: { id, isActive: true },
      select: { id: true },
    });

    if (!existing) {
      throw AppError.notFound('Medicine not found.');
    }

    const updated = await prisma.medicine.update({
      where: { id },
      data: { isActive: false },
    });

    return {
      message: 'Medicine deactivated.',
      medicine: formatMedicine(updated),
    };
  },
};
