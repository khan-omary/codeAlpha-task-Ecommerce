const Joi = require('joi');

const {
    updateProductImage,
    removeProductImage
} = require('../models/productImageModel');

const {
    saveProductImage,
    deleteProductImage
} = require('../services/imageService');

// Product ID validation
const productIdSchema = Joi.object({
    id: Joi.number()
        .integer()
        .positive()
        .max(4294967295)
        .required()
}).unknown(false).required();

// Clean up unused image
async function cleanupImage(imagePath) {
    if (!imagePath) {
        return;
    }

    try {
        await deleteProductImage(imagePath);
    } catch (err) {
        console.error(
            'Image cleanup failed:',
            err.code || err.name
        );
    }
}

// Upload or replace product image
async function uploadImage(req, res) {
    const { error, value } = productIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid product ID.'
        });
    }

    if (!req.file) {
        return res.status(400).json({
            message: 'Product image is required.'
        });
    }

    let newImagePath;

    try {
        const productId = value.id;

        newImagePath = await saveProductImage(req.file.buffer);

        const result = await updateProductImage(
            productId,
            newImagePath
        );

        await cleanupImage(result.oldImagePath);

        return res.status(200).json({
            message: 'Product image uploaded successfully.',
            productId,
            imagePath: result.newImagePath
        });

    } catch (err) {
        if (err.message === 'PRODUCT_NOT_FOUND') {
            await cleanupImage(newImagePath);

            return res.status(404).json({
                message: 'Product not found.'
            });
        }

        if (err.message === 'INVALID_IMAGE') {
            return res.status(400).json({
                message: 'Invalid or corrupted image.'
            });
        }

        if (err.message === 'IMAGE_TOO_LARGE') {
            return res.status(413).json({
                message: 'Image must not exceed 5MB.'
            });
        }

        console.error(
            'Image upload failed:',
            err.code || err.name
        );

        return res.status(500).json({
            message: 'Unable to upload product image.'
        });
    }
}

// Remove product image
async function removeImage(req, res) {
    const { error, value } = productIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid product ID.'
        });
    }

    try {
        const productId = value.id;

        const result = await removeProductImage(productId);

        if (!result.oldImagePath) {
            return res.status(404).json({
                message: 'Product image not found.'
            });
        }

        await cleanupImage(result.oldImagePath);

        return res.status(200).json({
            message: 'Product image removed successfully.'
        });

    } catch (err) {
        if (err.message === 'PRODUCT_NOT_FOUND') {
            return res.status(404).json({
                message: 'Product not found.'
            });
        }

        console.error(
            'Image removal failed:',
            err.code || err.name
        );

        return res.status(500).json({
            message: 'Unable to remove product image.'
        });
    }
}

module.exports = {
    uploadImage,
    removeImage
};