const { rateLimit } = require('express-rate-limit');

// General API rate limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,

    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        message: 'Too many requests. Please try again later.'
    }
});

// Login rate limiter
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,

    skipSuccessfulRequests: true,

    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        message: 'Too many failed login attempts. Please try again later.'
    }
});

// Registration rate limiter
const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,

    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        message: 'Too many registration attempts. Please try again later.'
    }
});

// Checkout rate limiter
const checkoutLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 5,

    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        message: 'Too many checkout requests. Please try again later.'
    }
});

// Product image upload rate limiter
const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,

    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        message: 'Too many image uploads. Please try again later.'
    }
});

module.exports = {
    apiLimiter,
    loginLimiter,
    registerLimiter,
    checkoutLimiter,
    uploadLimiter
};