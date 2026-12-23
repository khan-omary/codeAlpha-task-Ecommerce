const pool = require('../config/db');

// Get current product image
async function getProductImage(productId) {
    const [rows] = await pool.execute(
        `SELECT id, image_path
         FROM products
         WHERE id = ?
         LIMIT 1`,
        [productId]
    );

    return rows[0] ?? null;
}

// Replace or remove product image
async function updateProductImage(productId, imagePath) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT id, image_path
             FROM products
             WHERE id = ?
             FOR UPDATE`,
            [productId]
        );

        if (rows.length === 0) {
            throw new Error('PRODUCT_NOT_FOUND');
        }

        const oldImagePath = rows[0].image_path;

        await connection.execute(
            `UPDATE products
             SET image_path = ?
             WHERE id = ?`,
            [imagePath, productId]
        );

        await connection.commit();

        return {
            productId,
            oldImagePath,
            newImagePath: imagePath
        };

    } catch (err) {
        await connection.rollback();
        throw err;

    } finally {
        connection.release();
    }
}

// Remove image path from database
async function removeProductImage(productId) {
    return updateProductImage(productId, null);
}

module.exports = {
    getProductImage,
    updateProductImage,
    removeProductImage
};