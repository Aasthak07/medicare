import { appointmentService } from '../services/appointment.service.js';

export const appointmentController = {
  async createAppointment(req, res, next) {
    try {
      const result = await appointmentService.createAppointment(req.user.id, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listAppointments(req, res, next) {
    try {
      const result = await appointmentService.listAppointments(req.user, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async cancelAppointment(req, res, next) {
    try {
      const result = await appointmentService.cancelAppointment(req.user, req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async rescheduleAppointment(req, res, next) {
    try {
      const result = await appointmentService.rescheduleAppointment(
        req.user,
        req.params.id,
        req.body
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateAppointmentStatus(req, res, next) {
    try {
      const result = await appointmentService.updateAppointmentStatus(
        req.user,
        req.params.id,
        req.body
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getDoctorQueue(req, res, next) {
    try {
      const result = await appointmentService.getDoctorQueue(req.user.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
