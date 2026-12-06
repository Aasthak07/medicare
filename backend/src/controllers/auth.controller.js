import { authService } from '../services/auth.service.js';

export const authController = {
  async register(req, res, next) {
    try {
      const result = await authService.registerPatient(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const result = await authService.loginUser(req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async me(req, res, next) {
    try {
      const result = await authService.getCurrentUser(req.user.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req, res, next) {
    try {
      const result = await authService.changePassword(req.user.id, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
