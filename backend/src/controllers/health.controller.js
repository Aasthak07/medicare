import { healthService } from '../services/health.service.js';

export const healthController = {
  async getHealth(_req, res, next) {
    try {
      const report = await healthService.getSystemHealth();
      res.status(200).json(report);
    } catch (err) {
      next(err);
    }
  },
};
