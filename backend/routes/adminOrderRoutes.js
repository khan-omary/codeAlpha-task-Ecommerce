const express = require('express');

const authenticateUser = require('../middleware/authenticateUser');
const requireAdmin = require('../middleware/requireAdmin');

const {
    listOrders,
    getOrderDetails,
    changeOrderStatus
} = require('../controllers/adminOrderController');

const router = express.Router();

// Protect all admin order routes
router.use(authenticateUser, requireAdmin);

// Get all orders
router.get('/', listOrders);

// Get order details
router.get('/:id', getOrderDetails);

// Update order status
router.patch(
    '/:id/status',
    express.json({ limit: '10kb' }),
    changeOrderStatus
);

module.exports = router;