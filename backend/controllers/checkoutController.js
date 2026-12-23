const Joi = require('joi');

const {
    checkout
} = require('../services/checkoutService');

const idempotencySchema = Joi.string()
    .guid({ version: 'uuidv4' })
    .lowercase()
    .required();

async function checkoutCart(req, res, next) {
    const { error, value } = idempotencySchema.validate(
        req.get('Idempotency-Key')
    );

    if (error) {
        return res.status(400).json({
            message: 'A valid Idempotency-Key is required.'
        });
    }

    try {
        const userId = req.user.id;

        const order = await checkout(userId, value);

        return res.status(order.replayed ? 200 : 201).json({
            message: order.replayed
                ? 'Order already processed.'
                : 'Checkout completed successfully.',
            order
        });

    } catch (err) {
        switch (err.message) {
            case 'EMPTY_CART':
                return res.status(400).json({
                    message: 'Your cart is empty.'
                });

            case 'PRODUCT_NOT_FOUND':
                return res.status(404).json({
                    message: 'Product not found.'
                });

            case 'INSUFFICIENT_STOCK':
                return res.status(409).json({
                    message: 'Insufficient product stock.'
                });

            case 'INVALID_CART_QUANTITY':
                return res.status(409).json({
                    message: 'Invalid cart quantity.'
                });

            case 'ORDER_TOTAL_TOO_LARGE':
                return res.status(400).json({
                    message: 'Order total exceeds the allowed limit.'
                });

            default:
                return next(err);
        }
    }
}

module.exports = {
    checkoutCart
};