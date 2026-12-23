const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET?.trim()) {
    throw new Error('JWT_SECRET is not configured.');
}

async function authenticateUser(req, res, next) {
    try {
        const authorization = req.headers.authorization;

        if (!authorization) {
            return res.status(401).json({
                message: 'Authentication required.'
            });
        }

        const match = authorization.match(/^Bearer ([^\s]+)$/i);

        if (!match) {
            return res.status(401).json({
                message: 'Invalid authorization format.'
            });
        }

        const token = match[1];

        const decoded = jwt.verify(token, JWT_SECRET, {
            algorithms: ['HS256']
        });

        if (
            typeof decoded !== 'object' ||
            decoded === null ||
            typeof decoded.sub !== 'string' ||
            !/^[1-9]\d*$/.test(decoded.sub) ||
            !Number.isInteger(decoded.exp)
        ) {
            return res.status(401).json({
                message: 'Invalid authentication token.'
            });
        }

        const userId = Number(decoded.sub);

        if (
            !Number.isSafeInteger(userId) ||
            userId > 4294967295
        ) {
            return res.status(401).json({
                message: 'Invalid authentication token.'
            });
        }

        const [rows] = await pool.execute(
            `SELECT id, name, email, role
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [userId]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                message: 'User account not found.'
            });
        }

        const user = rows[0];

        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        return next();

    } catch (err) {
        return next(err);
    }
}

module.exports = authenticateUser;