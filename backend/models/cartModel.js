const pool = require('../config/db');

// Get customer cart
async function getCart(userId) {
    const [rows] = await pool.execute(
        `SELECT
            c.id,
            c.product_id,
            p.name,
            p.price,
            p.image_path,
            p.stock,
            c.quantity,
            (p.price * c.quantity) AS subtotal
         FROM cart_items AS c
         INNER JOIN products AS p
            ON c.product_id = p.id
         WHERE c.user_id = ?
         ORDER BY c.created_at DESC, c.id DESC`,
        [userId]
    );

    return rows;
}

// Add or update cart item
async function saveCartItem(userId, productId, quantity) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [products] = await connection.execute(
            `SELECT id, stock
             FROM products
             WHERE id = ?
             FOR UPDATE`,
            [productId]
        );

        if (products.length === 0) {
            throw new Error('PRODUCT_NOT_FOUND');
        }

        if (products[0].stock < quantity) {
            throw new Error('INSUFFICIENT_STOCK');
        }

        await connection.execute(
            `INSERT INTO cart_items
                (user_id, product_id, quantity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                quantity = ?`,
            [userId, productId, quantity, quantity]
        );

        await connection.commit();

        return {
            productId,
            quantity
        };

    } catch (err) {
        await connection.rollback();
        throw err;

    } finally {
        connection.release();
    }
}

// Remove one product from cart
async function removeCartItem(userId, productId) {
    const [result] = await pool.execute(
        `DELETE FROM cart_items
         WHERE user_id = ? AND product_id = ?`,
        [userId, productId]
    );

    return result.affectedRows;
}

// Clear customer cart
async function clearCart(userId) {
    const [result] = await pool.execute(
        `DELETE FROM cart_items
         WHERE user_id = ?`,
        [userId]
    );

    return result.affectedRows;
}

module.exports = {
    getCart,
    saveCartItem,
    removeCartItem,
    clearCart
};