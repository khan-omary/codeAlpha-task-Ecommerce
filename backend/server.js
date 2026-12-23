const express = require('express');
const path = require('node:path');

const userRoute = require('./routes/userRoute');
const productRoute = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminOrderRoutes = require('./routes/adminOrderRoutes');
const productImageRoutes = require('./routes/productImageRoutes');
const cartRoutes = require('./routes/cartRoutes');
const checkoutRoutes = require('./routes/checkoutRoutes');

const {
    helmetConfig,
    corsConfig,
    productImageHeaders
} = require('./config/security');

const {
    apiLimiter,
    loginLimiter,
    registerLimiter,
    checkoutLimiter,
    uploadLimiter
} = require('./middleware/rateLimiter');

const {
    notFoundHandler,
    errorHandler
} = require('./middleware/errorHandler');

const app = express();

const PORT = Number(process.env.PORT || 3000);

if (!process.env.JWT_SECRET?.trim()) {
    throw new Error('JWT_SECRET is not configured.');
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error('Invalid server port.');
}

app.disable('x-powered-by');

app.use(helmetConfig);
app.use(corsConfig);

app.use('/api', apiLimiter);

app.post('/api/users/login', loginLimiter);

app.post('/api/users/register', registerLimiter);

app.post('/api/checkout', checkoutLimiter);

app.put('/api/products/:id/image', uploadLimiter);

app.patch(
    '/api/admin/orders/:id/status',
    express.json({ limit: '10kb' })
);

app.use(express.json({
    limit: '100kb'
}));

app.use(
    '/uploads/products',
    productImageHeaders,
    express.static(
        path.join(__dirname, 'uploads', 'products'),
        {
            dotfiles: 'deny',
            index: false,
            maxAge: '1d',
            setHeaders: (res) => {
                res.setHeader(
                    'X-Content-Type-Options',
                    'nosniff'
                );
            }
        }
    )
);

app.get('/api/health', (req, res) => {
    return res.status(200).json({
        status: 'ok'
    });
});

app.use('/api/users', userRoute);

app.use('/api/products', productRoute);

app.use('/api/products', productImageRoutes);

app.use('/api/orders', orderRoutes);

app.use('/api/admin/orders', adminOrderRoutes);

app.use('/api/cart', cartRoutes);

app.use('/api/checkout', checkoutRoutes);

app.use(notFoundHandler);

app.use(errorHandler);

const server = app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
    console.error('Server startup failed:', err.code || err.name);
    process.exit(1);
});