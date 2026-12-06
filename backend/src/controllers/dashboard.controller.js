import { dashboardService } from '../services/dashboard.service.js';

export const dashboardController = {
  async patient(req, res, next) {
    try {
      const data = await dashboardService.getPatientDashboard(req.user.id);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  },

  async doctor(req, res, next) {
    try {
      const data = await dashboardService.getDoctorDashboard(req.user.id);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  },

  async pharmacist(_req, res, next) {
    try {
      const data = await dashboardService.getPharmacistDashboard();
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  },

  async admin(_req, res, next) {
    try {
      const data = await dashboardService.getAdminDashboard();
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  },
};
