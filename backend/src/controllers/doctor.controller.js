import { doctorService } from '../services/doctor.service.js';

export const doctorController = {
  async listSpecializations(_req, res, next) {
    try {
      const result = await doctorService.listSpecializations();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listDoctors(req, res, next) {
    try {
      const result = await doctorService.listDoctors(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getDoctorById(req, res, next) {
    try {
      const result = await doctorService.getDoctorById(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getDoctorSlots(req, res, next) {
    try {
      const result = await doctorService.getDoctorSlots(req.params.id, req.query.date);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
