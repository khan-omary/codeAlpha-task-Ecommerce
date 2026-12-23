const express = require('express');
const {listProducts, showProduct, addProduct,editProduct, removeProduct } = require('../controllers/productController');
const requireAdmin = require('../middleware/requireAdmin')
const authenticateUser = require('../middleware/authenticateUser');


const router = express.Router();

router.get('/', listProducts);
router.get('/:id', showProduct);
router.post('/', authenticateUser, requireAdmin, express.json(), addProduct);
router.patch('/:id', authenticateUser, requireAdmin, express.json(), editProduct);
router.delete('/:id', authenticateUser, requireAdmin, removeProduct);

module.exports = router;