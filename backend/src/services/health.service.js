import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

export const healthService = {
  async getSystemHealth() {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (_err) {
      throw AppError.serviceUnavailable('PostgreSQL database connection failed.');
    }

    return {
      status: 'ok',
      service: 'medicare-api',
      database: 'connected',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  },
};
