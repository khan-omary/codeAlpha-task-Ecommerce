const pool = require('../config/db');


async function createOrder(connection, userId, totalAmount) {

    const [result] = await connection.execute(
        `INSERT INTO orders (user_id, total_amount)
         VALUES (?, ?)`,
        [userId, totalAmount]
    );

    return result.insertId;
}

async function createOrderItem(connection, orderId, productId, quantity, unitPrice) {
    await connection.execute(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [orderId, productId, quantity, unitPrice]
    );
}


async function getOrdersByUserId(userId) {
    const [rows] = await pool.execute(
        `SELECT id, total_amount, status, created_at
         FROM orders WHERE user_id = ?
         ORDER BY created_at DESC, id DESC`,
        [userId]
    );
    return rows;
}

async function getOrderDetailsById(orderId, userId) {
    const [rows] = await pool.execute(
        `SELECT
            o.id AS order_id,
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
         INNER JOIN order_items AS oi
            ON o.id = oi.order_id
         INNER JOIN products AS p
            ON oi.product_id = p.id
         WHERE o.id = ? AND o.user_id = ?
         ORDER BY oi.id ASC`,
        [orderId, userId]
    );

    return rows;
}

async function getOrderForUpdate(connection, orderId, userId) {
    const [rows] = await connection.execute(
        `SELECT id, status
         FROM orders
         WHERE id = ? AND user_id = ?
         FOR UPDATE`,
        [orderId, userId]
    );

    return rows[0] ?? null;
}


async function getOrderItemsForCancellation(connection, orderId) {
    const [rows] = await connection.execute(
        `SELECT product_id, quantity
         FROM order_items
         WHERE order_id = ?
         ORDER BY product_id ASC`,
        [orderId]
    );

    return rows;
}


async function markOrderAsCancelled(connection, orderId, userId) {
    const [result] = await connection.execute(
        `UPDATE orders
         SET status = 'cancelled'
         WHERE id = ?
           AND user_id = ?
           AND status = 'pending'`,
        [orderId, userId]
    );

    return result.affectedRows === 1;
}


module.exports = { createOrder, createOrderItem, getOrdersByUserId, getOrderDetailsById, getOrderForUpdate, getOrderItemsForCancellation, markOrderAsCancelled};