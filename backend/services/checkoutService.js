const pool = require('../config/db');

const {
    getCartForCheckout,
    findCheckoutOrder,
    createCheckoutOrder,
    removeCheckedOutItems
} = require('../models/checkoutModel');

const {
    createOrderItem
} = require('../models/orderModel');

const {
    getProductForUpdate,
    decreaseStock
} = require('../models/productModel');

function priceToCents(price) {
    const value = String(price);

    if (!/^\d+(\.\d{1,2})?$/.test(value)) {
        throw new Error('INVALID_PRODUCT_PRICE');
    }

    const [whole, decimal = ''] = value.split('.');

    return BigInt(whole) * 100n +
        BigInt(decimal.padEnd(2, '0'));
}

function centsToPrice(cents) {
    const whole = cents / 100n;
    const decimal = String(cents % 100n).padStart(2, '0');

    return `${whole}.${decimal}`;
}

function existingOrderResponse(order) {
    return {
        orderId: order.id,
        totalAmount: order.total_amount,
        status: order.status,
        replayed: true
    };
}

async function checkout(userId, idempotencyKey) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const cartItems = await getCartForCheckout(
            connection,
            userId
        );

        const existingOrder = await findCheckoutOrder(
            connection,
            userId,
            idempotencyKey
        );

        if (existingOrder) {
            await connection.commit();

            return existingOrderResponse(existingOrder);
        }

        if (cartItems.length === 0) {
            throw new Error('EMPTY_CART');
        }

        let totalCents = 0n;

        const orderItems = [];

        for (const item of cartItems) {
            const product = await getProductForUpdate(
                connection,
                item.product_id
            );

            if (!product) {
                throw new Error('PRODUCT_NOT_FOUND');
            }

            if (
                !Number.isSafeInteger(item.quantity) ||
                item.quantity <= 0
            ) {
                throw new Error('INVALID_CART_QUANTITY');
            }

            if (product.stock < item.quantity) {
                throw new Error('INSUFFICIENT_STOCK');
            }

            const priceCents = priceToCents(product.price);

            totalCents += priceCents * BigInt(item.quantity);

            if (totalCents > 999999999999n) {
                throw new Error('ORDER_TOTAL_TOO_LARGE');
            }

            orderItems.push({
                productId: product.id,
                quantity: item.quantity,
                unitPrice: product.price
            });
        }

        const totalAmount = centsToPrice(totalCents);

        const orderId = await createCheckoutOrder(
            connection,
            userId,
            totalAmount,
            idempotencyKey
        );

        for (const item of orderItems) {
            const updated = await decreaseStock(
                connection,
                item.productId,
                item.quantity
            );

            if (!updated) {
                throw new Error('INSUFFICIENT_STOCK');
            }

            await createOrderItem(
                connection,
                orderId,
                item.productId,
                item.quantity,
                item.unitPrice
            );
        }

        const removedItems = await removeCheckedOutItems(
            connection,
            userId,
            cartItems
        );

        if (removedItems !== cartItems.length) {
            throw new Error('CART_CLEANUP_FAILED');
        }

        await connection.commit();

        return {
            orderId,
            totalAmount,
            status: 'pending',
            replayed: false
        };

    } catch (err) {
        await connection.rollback();

        if (err.code === 'ER_DUP_ENTRY') {
            const existingOrder = await findCheckoutOrder(
                connection,
                userId,
                idempotencyKey
            );

            if (existingOrder) {
                return existingOrderResponse(existingOrder);
            }
        }

        throw err;

    } finally {
        connection.release();
    }
}

module.exports = {
    checkout
};