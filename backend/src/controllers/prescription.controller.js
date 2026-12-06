import { prescriptionService } from '../services/prescription.service.js';

export const prescriptionController = {
  async createPrescription(req, res, next) {
    try {
      const result = await prescriptionService.createPrescription(req.user.id, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updatePrescription(req, res, next) {
    try {
      const result = await prescriptionService.updatePrescription(
        req.user.id,
        req.params.id,
        req.body
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listPrescriptions(req, res, next) {
    try {
      const result = await prescriptionService.listPrescriptions(req.user, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getPrescriptionById(req, res, next) {
    try {
      const result = await prescriptionService.getPrescriptionById(
        req.user,
        req.params.id
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
