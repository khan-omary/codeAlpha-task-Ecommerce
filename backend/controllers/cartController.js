const Joi = require('joi');

const {
    getCart,
    saveCartItem,
    removeCartItem,
    clearCart
} = require('../models/cartModel');

// Product ID validation
const productIdSchema = Joi.object({
    productId: Joi.number()
        .integer()
        .positive()
        .max(4294967295)
        .required()
}).unknown(false).required();

// Quantity validation
const quantitySchema = Joi.object({
    quantity: Joi.number()
        .integer()
        .positive()
        .max(4294967295)
        .strict()
        .required()
}).unknown(false).required();

// Get customer cart
async function getMyCart(req, res) {
    try {
        const userId = req.user.id;

        const items = await getCart(userId);

        let totalQuantity = 0;
        let totalCents = 0n;

        for (const item of items) {
            totalQuantity += item.quantity;

            totalCents += BigInt(
                String(item.subtotal).replace('.', '')
            );
        }

        const totalAmount =
            `${totalCents / 100n}.` +
            String(totalCents % 100n).padStart(2, '0');

        return res.status(200).json({
            items,
            summary: {
                totalProducts: items.length,
                totalQuantity,
                totalAmount
            }
        });

    } catch (err) {
        console.error('Get cart failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to retrieve cart.'
        });
    }
}

// Add or update cart item
async function setCartItem(req, res) {
    const params = productIdSchema.validate(req.params);

    if (params.error) {
        return res.status(400).json({
            message: 'Invalid product ID.'
        });
    }

    const { error, value } = quantitySchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const userId = req.user.id;
        const productId = params.value.productId;
        const quantity = value.quantity;

        const item = await saveCartItem(
            userId,
            productId,
            quantity
        );

        return res.status(200).json({
            message: 'Cart updated successfully.',
            item
        });

    } catch (err) {
        if (err.message === 'PRODUCT_NOT_FOUND') {
            return res.status(404).json({
                message: 'Product not found.'
            });
        }

        if (err.message === 'INSUFFICIENT_STOCK') {
            return res.status(409).json({
                message: 'Insufficient product stock.'
            });
        }

        console.error('Update cart failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to update cart.'
        });
    }
}

// Remove product from cart
async function deleteCartItem(req, res) {
    const { error, value } =
        productIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid product ID.'
        });
    }

    try {
        const affectedRows = await removeCartItem(
            req.user.id,
            value.productId
        );

        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'Cart item not found.'
            });
        }

        return res.status(200).json({
            message: 'Product removed from cart.'
        });

    } catch (err) {
        console.error('Remove cart item failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to remove cart item.'
        });
    }
}

// Clear entire cart
async function clearMyCart(req, res) {
    try {
        const removedItems = await clearCart(req.user.id);

        return res.status(200).json({
            message: 'Cart cleared successfully.',
            removedItems
        });

    } catch (err) {
        console.error('Clear cart failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to clear cart.'
        });
    }
}

module.exports = {
    getMyCart,
    setCartItem,
    deleteCartItem,
    clearMyCart
};