const helmet = require('helmet');
const cors = require('cors');

const allowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

if (allowedOrigins.length === 0) {
    throw new Error('CLIENT_URL is not configured.');
}

const helmetConfig = helmet({
    crossOriginResourcePolicy: {
        policy: 'same-origin'
    },

    strictTransportSecurity:
        process.env.NODE_ENV === 'production'
            ? {
                maxAge: 31536000,
                includeSubDomains: true
            }
            : false,

    referrerPolicy: {
        policy: 'no-referrer'
    },

    frameguard: {
        action: 'deny'
    }
});

const corsConfig = cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(null, false);
    },

    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],

    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Idempotency-Key'
    ],

    credentials: false,

    maxAge: 600,

    optionsSuccessStatus: 204
});

function productImageHeaders(req, res, next) {
    res.setHeader(
        'Cross-Origin-Resource-Policy',
        'cross-origin'
    );

    next();
}

module.exports = {
    helmetConfig,
    corsConfig,
    productImageHeaders
};