import { adminService } from '../services/admin.service.js';

export const adminController = {
  async listDoctors(req, res, next) {
    try {
      const result = await adminService.listDoctors(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async createDoctor(req, res, next) {
    try {
      const result = await adminService.createDoctor(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateDoctor(req, res, next) {
    try {
      const result = await adminService.updateDoctor(req.params.id, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async toggleDoctorStatus(req, res, next) {
    try {
      const result = await adminService.setDoctorStatus(
        req.params.id,
        req.body.isActive
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async deleteDoctor(req, res, next) {
    try {
      const result = await adminService.setDoctorStatus(req.params.id, false);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listPatients(req, res, next) {
    try {
      const result = await adminService.listPatients(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async createPatient(req, res, next) {
    try {
      const result = await adminService.createPatient(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updatePatient(req, res, next) {
    try {
      const result = await adminService.updatePatient(req.params.id, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async togglePatientStatus(req, res, next) {
    try {
      const result = await adminService.setPatientStatus(
        req.params.id,
        req.body.isActive
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async deletePatient(req, res, next) {
    try {
      const result = await adminService.setPatientStatus(req.params.id, false);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async globalSearch(req, res, next) {
    try {
      const term = req.query.q ?? req.query.search ?? '';
      const result = await adminService.globalSearch(term);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async exportAppointments(req, res, next) {
    try {
      const csv = await adminService.exportAppointmentsCsv(req.query);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="appointments-export.csv"'
      );
      res.status(200).send(csv);
    } catch (err) {
      next(err);
    }
  },

  async exportOrders(req, res, next) {
    try {
      const csv = await adminService.exportOrdersCsv(req.query);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="orders-export.csv"');
      res.status(200).send(csv);
    } catch (err) {
      next(err);
    }
  },
};
