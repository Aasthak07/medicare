import { medicineService } from '../services/medicine.service.js';

export const medicineController = {
  async listCategories(_req, res, next) {
    try {
      const result = await medicineService.listCategories();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listMedicines(req, res, next) {
    try {
      const result = await medicineService.listMedicines(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listLowStock(req, res, next) {
    try {
      const result = await medicineService.listLowStockMedicines(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getMedicineById(req, res, next) {
    try {
      const result = await medicineService.getMedicineById(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async createMedicine(req, res, next) {
    try {
      const result = await medicineService.createMedicine(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateMedicine(req, res, next) {
    try {
      const result = await medicineService.updateMedicine(req.params.id, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async deleteMedicine(req, res, next) {
    try {
      const result = await medicineService.deleteMedicine(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
