const express = require('express');
const authenticateUser = require('../middleware/authenticateUser');

const {
    submitOrder,
    getMyOrders,
    getOrderDetails,
    cancelMyOrder
} = require('../controllers/orderController');

const router = express.Router();

// Create Order
router.post('/', authenticateUser, express.json(), submitOrder);

// Get My Orders
router.get('/my-orders', authenticateUser, getMyOrders);

// Get Order Details
router.get('/:id', authenticateUser, getOrderDetails);

// Cancel Order
router.patch('/:id/cancel', authenticateUser, cancelMyOrder);

module.exports = router;