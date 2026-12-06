import { profileService } from '../services/profile.service.js';

export const profileController = {
  async getProfile(req, res, next) {
    try {
      const result = await profileService.getProfile(req.user.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const result = await profileService.updateProfile(
        req.user.id,
        req.user.role,
        req.body
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
