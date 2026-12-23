const express = require('express');

const authenticateUser = require('../middleware/authenticateUser');
const requireAdmin = require('../middleware/requireAdmin');
const uploadProductImage = require('../middleware/uploadProductImage');

const {
    uploadImage,
    removeImage
} = require('../controllers/productImageController');

const router = express.Router();

// Upload or replace product image
router.put(
    '/:id/image',
    authenticateUser,
    requireAdmin,
    uploadProductImage,
    uploadImage
);

// Delete product image
router.delete(
    '/:id/image',
    authenticateUser,
    requireAdmin,
    removeImage
);

module.exports = router;