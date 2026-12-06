import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginatedResponse, parsePagination } from '../utils/pagination.js';
import { dbDateToYMD, formatDateYMD } from '../utils/slots.js';

const ORDER_INCLUDE = {
  patient: {
    select: {
      id: true,
      userId: true,
      address: true,
      user: { select: { name: true, email: true, phone: true } },
    },
  },
  prescription: {
    select: { id: true, appointmentId: true },
  },
  items: {
    include: {
      medicine: {
        select: { id: true, name: true, category: true },
      },
    },
  },
};

function formatOrder(order) {
  return {
    id: order.id,
    orderCode: `ORD-${order.id.slice(0, 8).toUpperCase()}`,
    patientId: order.patientId,
    prescriptionId: order.prescriptionId,
    totalAmount: Number(order.totalAmount),
    status: order.status,
    createdAt: order.createdAt,
    patient: order.patient
      ? {
          id: order.patient.id,
          name: order.patient.user.name,
          phone: order.patient.user.phone,
          address: order.patient.address,
        }
      : undefined,
    items: order.items.map((item) => ({
      id: item.id,
      medicineId: item.medicineId,
      medicineName: item.medicine.name,
      category: item.medicine.category,
      qty: item.qty,
      unitPrice: Number(item.price),
      lineTotal: Number((Number(item.price) * item.qty).toFixed(2)),
    })),
  };
}

function mergeOrderItems(rawItems) {
  const map = new Map();
  for (const item of rawItems) {
    map.set(item.medicineId, (map.get(item.medicineId) || 0) + item.qty);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([medicineId, qty]) => ({ medicineId, qty }));
}

export const orderService = {
  async createOrder(userId, { items: rawItems, prescriptionId }) {
    const patient = await prisma.patient.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!patient) {
      throw AppError.notFound('Patient profile not found.');
    }

    if (prescriptionId) {
      const rx = await prisma.prescription.findUnique({
        where: { id: prescriptionId },
        select: { id: true, patientId: true },
      });
      if (!rx) {
        throw AppError.notFound('Referenced prescription not found.');
      }
      if (rx.patientId !== patient.id) {
        throw AppError.forbidden('You cannot order using another patient’s prescription.');
      }
    }

    const items = mergeOrderItems(rawItems);
    const todayYMD = formatDateYMD(new Date());

    const createdOrder = await prisma.$transaction(async (tx) => {
      const medicineIds = items.map((i) => i.medicineId);
      const medicines = await tx.medicine.findMany({
        where: { id: { in: medicineIds } },
      });

      const medMap = new Map(medicines.map((m) => [m.id, m]));
      let totalAmount = 0;
      const orderItemsData = [];

      for (const item of items) {
        const med = medMap.get(item.medicineId);
        if (!med || !med.isActive) {
          throw AppError.badRequest('One or more selected medicines are unavailable.');
        }

        // Reject expired medicines (R8)
        if (dbDateToYMD(med.expiryDate) < todayYMD) {
          throw AppError.badRequest(`${med.name} is expired and cannot be ordered.`);
        }

        // Atomic conditional stock decrement inside the transaction
        const updatedRows = await tx.$executeRaw`
          UPDATE "medicines"
          SET "stock" = "stock" - ${item.qty}, "updated_at" = NOW()
          WHERE "id" = ${item.medicineId}
            AND "is_active" = true
            AND "stock" >= ${item.qty}
        `;

        if (updatedRows === 0) {
          const latest = await tx.medicine.findUnique({
            where: { id: item.medicineId },
            select: { name: true, stock: true },
          });
          if (!latest || latest.stock <= 0) {
            throw AppError.badRequest(`${med.name}: Out of stock`);
          }
          throw AppError.badRequest(
            `${med.name}: Only ${latest.stock} left in stock`
          );
        }

        const unitPrice = Number(med.price);
        totalAmount += unitPrice * item.qty;
        orderItemsData.push({
          medicineId: med.id,
          qty: item.qty,
          price: med.price,
        });
      }

      return tx.order.create({
        data: {
          patientId: patient.id,
          prescriptionId: prescriptionId || null,
          totalAmount: totalAmount.toFixed(2),
          status: 'PENDING',
          items: {
            create: orderItemsData,
          },
        },
        include: ORDER_INCLUDE,
      });
    });

    return { order: formatOrder(createdOrder) };
  },

  async listOrders(user, query) {
    const { page, limit, skip, search } = parsePagination(query);
    const { status } = query;
    const where = {};

    if (user.role === 'PATIENT') {
      where.patient = { userId: user.id };
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
        {
          items: {
            some: { medicine: { name: { contains: search, mode: 'insensitive' } } },
          },
        },
      ];
    }

    const [total, records] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: ORDER_INCLUDE,
      }),
    ]);

    return buildPaginatedResponse({
      items: records.map(formatOrder),
      total,
      page,
      limit,
    });
  },

  async getOrderById(user, orderId) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw AppError.notFound('Order not found.');
    }

    if (user.role === 'PATIENT' && order.patient.userId !== user.id) {
      throw AppError.forbidden('You can only view your own pharmacy orders.');
    }

    return { order: formatOrder(order) };
  },

  async updateOrderStatus(orderId, { status }) {
    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw AppError.notFound('Order not found.');
      }

      if (order.status !== 'PENDING') {
        throw AppError.badRequest(
          `Order is already ${order.status} and cannot be updated.`
        );
      }

      if (status === 'CANCELLED') {
        for (const item of order.items) {
          await tx.medicine.update({
            where: { id: item.medicineId },
            data: { stock: { increment: item.qty } },
          });
        }
      }

      return tx.order.update({
        where: { id: order.id },
        data: { status },
        include: ORDER_INCLUDE,
      });
    });

    return { order: formatOrder(updated) };
  },
};
