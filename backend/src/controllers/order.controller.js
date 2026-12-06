import { orderService } from '../services/order.service.js';

export const orderController = {
  async createOrder(req, res, next) {
    try {
      const result = await orderService.createOrder(req.user.id, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listOrders(req, res, next) {
    try {
      const result = await orderService.listOrders(req.user, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getOrderById(req, res, next) {
    try {
      const result = await orderService.getOrderById(req.user, req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateOrderStatus(req, res, next) {
    try {
      const result = await orderService.updateOrderStatus(req.params.id, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
