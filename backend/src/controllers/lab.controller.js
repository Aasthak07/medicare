import { labService } from '../services/lab.service.js';

export const labController = {
  async listLabTests(req, res, next) {
    try {
      const result = await labService.listLabTests(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async createLabBooking(req, res, next) {
    try {
      const result = await labService.createLabBooking(req.user, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listLabBookings(req, res, next) {
    try {
      const result = await labService.listLabBookings(req.user, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateLabBookingStatus(req, res, next) {
    try {
      const result = await labService.updateLabBookingStatus(
        req.params.id,
        req.body.status,
        req.file
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async downloadReport(req, res, next) {
    try {
      const { filePath, filename } = await labService.getLabReportFile(
        req.user,
        req.params.id
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      res.sendFile(filePath);
    } catch (err) {
      next(err);
    }
  },
};
