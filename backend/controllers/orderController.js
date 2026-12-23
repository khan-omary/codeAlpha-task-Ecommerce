const Joi = require('joi');
const {
    placeOrder,
    cancelOrder
} = require('../services/orderService');
const { getOrdersByUserId, getOrderDetailsById } = require('../models/orderModel');


const orderItemSchema = Joi.object({
    productId: Joi.number().integer().min(1).max(4294967295).strict().required(),
    quantity: Joi.number().integer().min(1).max(4294967295).strict().required()
}).unknown(false);

const orderSchema = Joi.object({
    items: Joi.array().items(orderItemSchema).min(1).unique('productId').required()
}).unknown(false).required();

const orderIdSchema = Joi.object({
    id: Joi.number().integer().positive().max(4294967295).required()
}).unknown(false).required();


async function submitOrder(req, res) {

    const { error, value } = orderSchema.validate(req.body);

    if (error) {
        return res.status(400).json({ message: error.details[0].message
        });
    }

    try {
        const order = await placeOrder(req.user.id,value.items);

        return res.status(201).json({
            message: 'Order placed successfully.',
            orderId: order.orderId,
            totalAmount: order.totalAmount
        });

    } catch (err) {

        switch (err.message) {

            case 'PRODUCT_NOT_FOUND':
                return res.status(404).json({ message: 'Product not found.'});

            case 'INSUFFICIENT_STOCK':
                return res.status(409).json({ message: 'Insufficient stock.'});

            case 'DUPLICATE_PRODUCT':
                return res.status(400).json({message: 'Duplicate product.'});

            case 'EMPTY_ORDER':
            case 'INVALID_ORDER_ITEM':
            case 'ORDER_TOTAL_TOO_LARGE':
                return res.status(400).json({ message: 'Invalid order.'});

            default:
                console.error( 'Order creation failed:',err.code || err.name);

                return res.status(500).json({
                    message: 'Unable to place order.'
                });
        }
    }
}

async function getMyOrders(req, res) {
    try {
        const userId = req.user.id;
        const orders = await getOrdersByUserId(userId);
        return res.status(200).json({orders});

    } catch (err) {
        console.error('Get orders failed:', err.code || err.name);
        return res.status(500).json({
            message: 'Unable to retrieve orders.'
        });
    }
}


async function getOrderDetails(req, res) {
    const { error, value } = orderIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid order ID.'
        });
    }

    try {
        const orderId = value.id;
        const userId = req.user.id;

        const rows = await getOrderDetailsById(orderId, userId);

        if (rows.length === 0) {
            return res.status(404).json({
                message: 'Order not found.'
            });
        }

        const order = {
            id: rows[0].order_id,
            totalAmount: rows[0].total_amount,
            status: rows[0].status,
            createdAt: rows[0].created_at,

            items: rows.map(row => ({
                productId: row.product_id,
                productName: row.product_name,
                imagePath: row.image_path,
                quantity: row.quantity,
                unitPrice: row.unit_price,
                subtotal: row.subtotal
            }))
        };

        return res.status(200).json({ order });

    } catch (err) {
        console.error('Get order details failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to retrieve order details.'
        });
    }
}


async function cancelMyOrder(req, res) {
    const { error, value } = orderIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid order ID.'
        });
    }

    try {
        const orderId = value.id;
        const userId = req.user.id;

        const order = await cancelOrder(orderId, userId);

        return res.status(200).json({
            message: 'Order cancelled successfully.',
            order
        });

    } catch (err) {
        if (err.message === 'ORDER_NOT_FOUND') {
            return res.status(404).json({
                message: 'Order not found.'
            });
        }

        if (err.message === 'ORDER_NOT_CANCELLABLE') {
            return res.status(409).json({
                message: 'Only pending orders can be cancelled.'
            });
        }

        console.error('Cancel order failed:', err.code || err.message);

        return res.status(500).json({
            message: 'Unable to cancel order.'
        });
    }
}

module.exports = { submitOrder, getMyOrders, getOrderDetails, cancelMyOrder };