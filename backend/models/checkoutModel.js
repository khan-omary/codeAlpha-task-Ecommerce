async function getCartForCheckout(connection, userId) {
    const [rows] = await connection.execute(
        `SELECT id, product_id, quantity
         FROM cart_items
         WHERE user_id = ?
         ORDER BY product_id ASC
         FOR UPDATE`,
        [userId]
    );

    return rows;
}

async function findCheckoutOrder(connection, userId, key) {
    const [rows] = await connection.execute(
        `SELECT id, total_amount, status
         FROM orders
         WHERE user_id = ?
           AND idempotency_key = ?
         LIMIT 1`,
        [userId, key]
    );

    return rows[0] ?? null;
}

async function createCheckoutOrder(
    connection,
    userId,
    totalAmount,
    key
) {
    const [result] = await connection.execute(
        `INSERT INTO orders
            (user_id, total_amount, idempotency_key)
         VALUES (?, ?, ?)`,
        [userId, totalAmount, key]
    );

    return result.insertId;
}

async function removeCheckedOutItems(connection, userId, items) {
    if (items.length === 0) {
        return 0;
    }

    const ids = items.map(item => item.id);

    const placeholders = ids.map(() => '?').join(', ');

    const [result] = await connection.execute(
        `DELETE FROM cart_items
         WHERE user_id = ?
         AND id IN (${placeholders})`,
        [userId, ...ids]
    );

    return result.affectedRows;
}

module.exports = {
    getCartForCheckout,
    findCheckoutOrder,
    createCheckoutOrder,
    removeCheckedOutItems
};