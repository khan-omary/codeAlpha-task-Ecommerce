const pool = require('../config/db');

const {
    createOrder,
    createOrderItem,
    getOrderForUpdate,
    getOrderItemsForCancellation,
    markOrderAsCancelled
} = require('../models/orderModel');

const {
    getProductForUpdate,
    decreaseStock,
    restoreStock
} = require('../models/productModel');



async function placeOrder(userId, items) {
    if (!Array.isArray(items) || items.length === 0) {
        throw new Error('EMPTY_ORDER');
    }

    const seen = new Set();

    for (const item of items) {
        if (!item ||
            !Number.isSafeInteger(item.productId) || item.productId < 1 ||
            !Number.isSafeInteger(item.quantity) || item.quantity < 1) {
            throw new Error('INVALID_ORDER_ITEM');
        }

        if (seen.has(item.productId)) {
            throw new Error('DUPLICATE_PRODUCT');
        }

        seen.add(item.productId);
    }

    const sortedItems = [...items].sort((a, b) => a.productId - b.productId);
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const orderLines = [];
        let totalCents = 0n;

        for (const { productId, quantity } of sortedItems) {
            const product = await getProductForUpdate(connection, productId);

            if (!product) {
                throw new Error('PRODUCT_NOT_FOUND');
            }

            if (product.stock < quantity) {
                throw new Error('INSUFFICIENT_STOCK');
            }

            // mysql2 returns DECIMAL(10,2) prices as strings, e.g. "500.00".
            const unitCents = BigInt(product.price.replace('.', ''));
            totalCents += unitCents * BigInt(quantity);

            orderLines.push({ productId, quantity, unitPrice: product.price });
        }

        // Maximum value of orders.total_amount DECIMAL(12,2), in cents.
        if (totalCents > 999999999999n) {
            throw new Error('ORDER_TOTAL_TOO_LARGE');
        }

        const fraction = String(totalCents % 100n).padStart(2, '0');
        const totalAmount = `${totalCents / 100n}.${fraction}`;
        const orderId = await createOrder(connection, userId, totalAmount);

        for (const { productId, quantity, unitPrice } of orderLines) {
            const updated = await decreaseStock(connection, productId, quantity);

            if (!updated) {
                throw new Error('INSUFFICIENT_STOCK');
            }

            await createOrderItem(connection, orderId, productId, quantity, unitPrice);
        }

        await connection.commit();
        return { orderId, totalAmount };
    } catch (err) {
        await connection.rollback();
        throw err;
    } finally {
        connection.release();
    }
}


async function cancelOrder(orderId, userId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const order = await getOrderForUpdate(
            connection,
            orderId,
            userId
        );

        if (!order) {
            throw new Error('ORDER_NOT_FOUND');
        }

        if (order.status !== 'pending') {
            throw new Error('ORDER_NOT_CANCELLABLE');
        }

        const items = await getOrderItemsForCancellation(
            connection,
            orderId
        );

        if (items.length === 0) {
            throw new Error('ORDER_ITEMS_NOT_FOUND');
        }

        for (const item of items) {
            const restored = await restoreStock(
                connection,
                item.product_id,
                item.quantity
            );

            if (!restored) {
                throw new Error('STOCK_RESTORE_FAILED');
            }
        }

        const cancelled = await markOrderAsCancelled(
            connection,
            orderId,
            userId
        );

        if (!cancelled) {
            throw new Error('ORDER_NOT_CANCELLABLE');
        }

        await connection.commit();

        return {
            orderId,
            status: 'cancelled'
        };

    } catch (err) {
        await connection.rollback();
        throw err;

    } finally {
        connection.release();
    }
}


module.exports = { placeOrder, cancelOrder };