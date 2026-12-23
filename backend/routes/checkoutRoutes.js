const express = require('express');

const authenticateUser = require('../middleware/authenticateUser');

const {
    checkoutCart
} = require('../controllers/checkoutController');

const router = express.Router();
router.post('/', authenticateUser, checkoutCart);

module.exports = router;