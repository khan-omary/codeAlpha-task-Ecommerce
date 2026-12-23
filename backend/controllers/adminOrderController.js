const Joi = require('joi');

const {
    getAllOrders,
    countOrders,
    getAdminOrderDetails,
    updateOrderStatus,
    findOrderById
} = require('../models/adminOrderModel');

// Order ID validation
const orderIdSchema = Joi.object({
    id: Joi.number()
        .integer()
        .positive()
        .max(4294967295)
        .required()
}).unknown(false).required();

// Pagination and filtering validation
const orderQuerySchema = Joi.object({
    page: Joi.number()
        .integer()
        .min(1)
        .max(1000000)
        .default(1),

    limit: Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(10),

    status: Joi.string()
        .valid('pending', 'shipped', 'delivered', 'cancelled')
}).unknown(false).required();

// Update status validation
const updateStatusSchema = Joi.object({
    status: Joi.string()
        .valid('shipped', 'delivered')
        .required()
}).unknown(false).required();

// Get all orders
async function listOrders(req, res) {
    const { error, value } = orderQuerySchema.validate(req.query);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const { page, limit, status } = value;

        const offset = (page - 1) * limit;

        const [orders, total] = await Promise.all([
            getAllOrders({ status, limit, offset }),
            countOrders(status)
        ]);

        return res.status(200).json({
            orders,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (err) {
        console.error('List orders failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to retrieve orders.'
        });
    }
}

// Get order details
async function getOrderDetails(req, res) {
    const { error, value } = orderIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid order ID.'
        });
    }

    try {
        const rows = await getAdminOrderDetails(value.id);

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

            customer: {
                id: rows[0].user_id,
                name: rows[0].customer_name,
                email: rows[0].customer_email
            },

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
        console.error('Order details failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to retrieve order details.'
        });
    }
}

// Update order status
async function changeOrderStatus(req, res) {
    const params = orderIdSchema.validate(req.params);

    if (params.error) {
        return res.status(400).json({
            message: 'Invalid order ID.'
        });
    }

    const { error, value } = updateStatusSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const orderId = params.value.id;
        const { status } = value;

        const updated = await updateOrderStatus(orderId, status);

        if (!updated) {
            const order = await findOrderById(orderId);

            if (!order) {
                return res.status(404).json({
                    message: 'Order not found.'
                });
            }

            return res.status(409).json({
                message: 'Invalid order status transition.'
            });
        }

        return res.status(200).json({
            message: 'Order status updated successfully.',
            orderId,
            status
        });

    } catch (err) {
        console.error('Update order failed:', err.code || err.name);

        return res.status(500).json({
            message: 'Unable to update order status.'
        });
    }
}

module.exports = {
    listOrders,
    getOrderDetails,
    changeOrderStatus
};