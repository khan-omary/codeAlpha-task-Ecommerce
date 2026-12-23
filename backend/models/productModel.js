
const pool = require('../config/db');

async function getAllProducts() {
    const [rows] = await pool.execute(`
        SELECT id, name, description, price, stock, image_path
        FROM products
        ORDER BY id DESC
    `);

    return rows;
}

async function getProductById(id) {
    const [row] = await pool.execute(`select id, name ,description, price, stock, image_path
        FROM products
        where id = ? `, [id]);
        return row[0] ?? null;
}


async function createProduct({name, price, stock, description=null, image_path=null}) {
    const [result] = await pool.execute(
        `insert into products(name, price, stock, description, image_path)
        values (?, ?, ?, ?, ?)`,[name, price,stock, description, image_path]);

        return result.insertId;
}

async function updateProduct(id, changes) {
    const allowedFields = ['name', 'price', 'stock', 'description'];
    const fields = Object.keys(changes);

    if (fields.length === 0) {
        throw new Error('Choose at least one field to update.');
    }

    const assignments = [];
    const values = [];

    for (const field of fields) {
        if (!allowedFields.includes(field)) {
            throw new Error(`Invalid product field: ${field}`);
        }

        assignments.push(`${field} = ?`);
        values.push(changes[field]);
    }

    values.push(id);

    const [result] = await pool.execute(
        `UPDATE products SET ${assignments.join(', ')} WHERE id = ?`,
        values
    );

    return result.affectedRows;
}

async function  deleteProduct(id) {
    const [result] =await pool.execute(`
        DELETE from products where id=? `,[id]);
    return result.affectedRows;
}

async function getProductForUpdate(connection, productId) {
    const [rows] = await connection.execute(
        `SELECT id, price, stock
         FROM products
         WHERE id = ?
         FOR UPDATE`,
        [productId]
    );

    return rows[0] ?? null;
}


async function decreaseStock(connection, productId, quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
        throw new Error('Quantity must be a positive integer.');
    }

    const [result] = await connection.execute(
        `UPDATE products
         SET stock = stock - ?
         WHERE id = ? AND stock >= ?`,
        [quantity, productId, quantity]
    );

    return result.affectedRows === 1;
}


async function restoreStock(connection, productId, quantity) {
    const [result] = await connection.execute(
        `UPDATE products
         SET stock = stock + ?
         WHERE id = ?`,
        [quantity, productId]
    );

    return result.affectedRows === 1;
}


module.exports = { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct, getProductForUpdate, decreaseStock, restoreStock};