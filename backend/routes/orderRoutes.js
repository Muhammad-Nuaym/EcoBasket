const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  updateOrderPaymentStatus,
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect);

// Customer routes
router.post('/', createOrder);
router.get('/my-orders', getMyOrders);

// Admin routes
router.get('/', adminOnly, getAllOrders);
router.patch('/:id/status', adminOnly, updateOrderStatus);
router.patch('/:id/payment-status', adminOnly, updateOrderPaymentStatus);

// Order details (owner or admin)
router.get('/:id', getOrderById);

module.exports = router;
