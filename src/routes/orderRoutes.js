const express = require("express");
const orderService = require("../services/orderService");
const { authenticateToken } = require("../middlewares/authMiddleware");

const router = express.Router();
router.use(authenticateToken);

function withErrorHandling(handler) {
  // Express 4 nao captura erro async automaticamente.
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}

router.post(
  "/order",
  withErrorHandling(async (req, res) => {
    const result = await orderService.createOrder(req.body);
    return res.status(result.status).json(result.body);
  }),
);

router.get(
  "/order/list",
  withErrorHandling(async (_req, res) => {
    const result = await orderService.listOrders();
    return res.status(result.status).json(result.body);
  }),
);

router.get(
  "/order/:orderId",
  withErrorHandling(async (req, res) => {
    const result = await orderService.getOrder(req.params.orderId);
    return res.status(result.status).json(result.body);
  }),
);

router.put(
  "/order/:orderId",
  withErrorHandling(async (req, res) => {
    const result = await orderService.updateOrder(req.params.orderId, req.body);
    return res.status(result.status).json(result.body);
  }),
);

router.delete(
  "/order/:orderId",
  withErrorHandling(async (req, res) => {
    const result = await orderService.deleteOrder(req.params.orderId);
    return res.status(result.status).json(result.body);
  }),
);

module.exports = router;
