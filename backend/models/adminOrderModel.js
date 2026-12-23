const pool = require('../config/db');

// Get all orders with pagination and filtering
async function getAllOrders({ status, limit, offset }) {
    const conditions = [];
    const values = [];

    if (status) {
        conditions.push('o.status = ?');
        values.push(status);
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [rows] = await pool.execute(
        `SELECT
            o.id,
            o.user_id,
            u.name AS customer_name,
            u.email AS customer_email,
            o.total_amount,
            o.status,
            o.created_at
         FROM orders AS o
         INNER JOIN users AS u
            ON o.user_id = u.id
         ${whereClause}
         ORDER BY o.created_at DESC, o.id DESC
         LIMIT ? OFFSET ?`,
        [...values, String(limit), String(offset)]
    );

    return rows;
}

// Count orders for pagination
async function countOrders(status) {
    const whereClause = status
        ? 'WHERE status = ?'
        : '';

    const values = status ? [status] : [];

    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM orders
         ${whereClause}`,
        values
    );

    return Number(rows[0].total);
}

// Get a specific order with customer and product details
async function getAdminOrderDetails(orderId) {
    const [rows] = await pool.execute(
        `SELECT
            o.id AS order_id,
            o.user_id,
            u.name AS customer_name,
            u.email AS customer_email,
            o.total_amount,
            o.status,
            o.created_at,
            oi.product_id,
            p.name AS product_name,
            p.image_path,
            oi.quantity,
            oi.unit_price,
            (oi.quantity * oi.unit_price) AS subtotal
         FROM orders AS o
         INNER JOIN users AS u
            ON o.user_id = u.id
         INNER JOIN order_items AS oi
            ON o.id = oi.order_id
         INNER JOIN products AS p
            ON oi.product_id = p.id
         WHERE o.id = ?
         ORDER BY oi.id ASC`,
        [orderId]
    );

    return rows;
}

// Update order status with controlled transitions
async function updateOrderStatus(orderId, newStatus) {
    const transitions = {
        shipped: 'pending',
        delivered: 'shipped'
    };

    if (!Object.hasOwn(transitions, newStatus)) {
        throw new Error('INVALID_ORDER_STATUS');
    }

    const currentStatus = transitions[newStatus];

    const [result] = await pool.execute(
        `UPDATE orders
         SET status = ?
         WHERE id = ?
           AND status = ?`,
        [newStatus, orderId, currentStatus]
    );

    return result.affectedRows === 1;
}

// Check whether an order exists
async function findOrderById(orderId) {
    const [rows] = await pool.execute(
        `SELECT id, status
         FROM orders
         WHERE id = ?
         LIMIT 1`,
        [orderId]
    );

    return rows[0] ?? null;
}

module.exports = {
    getAllOrders,
    countOrders,
    getAdminOrderDetails,
    updateOrderStatus,
    findOrderById
};