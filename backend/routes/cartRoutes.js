const express = require('express');

const authenticateUser =
    require('../middleware/authenticateUser');

const {
    getMyCart,
    setCartItem,
    deleteCartItem,
    clearMyCart
} = require('../controllers/cartController');

const router = express.Router();
router.use(authenticateUser);
router.get('/', getMyCart);
router.put('/items/:productId', setCartItem);
router.delete('/items/:productId', deleteCartItem);
router.delete('/', clearMyCart);

module.exports = router;