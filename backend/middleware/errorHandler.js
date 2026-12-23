function notFoundHandler(req, res) {
    return res.status(404).json({
        message: 'Route not found.'
    });
}

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: 'Invalid JSON format.'
        });
    }

    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            message: 'Request body is too large.'
        });
    }

    if (
        err.type === 'encoding.unsupported' ||
        err.type === 'charset.unsupported'
    ) {
        return res.status(415).json({
            message: 'Unsupported request encoding.'
        });
    }

    if (err.isJoi) {
        return res.status(400).json({
            message: 'Invalid input data.'
        });
    }

    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            message: 'Your session has expired.'
        });
    }

    if (
        err.name === 'JsonWebTokenError' ||
        err.name === 'NotBeforeError'
    ) {
        return res.status(401).json({
            message: 'Invalid authentication token.'
        });
    }

    if (err.name === 'MulterError') {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({
                message: 'File size exceeds the allowed limit.'
            });
        }

        return res.status(400).json({
            message: 'Invalid file upload.'
        });
    }

    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            message: 'Record already exists.'
        });
    }

    if (
        err.code === 'ER_ROW_IS_REFERENCED_2' ||
        err.code === 'ER_NO_REFERENCED_ROW_2'
    ) {
        return res.status(409).json({
            message: 'Database relationship conflict.'
        });
    }

    if (
        err.code === 'ER_LOCK_DEADLOCK' ||
        err.code === 'ER_LOCK_WAIT_TIMEOUT'
    ) {
        return res.status(503).json({
            message: 'Service temporarily unavailable.'
        });
    }

    if (
        err.code === 'ECONNREFUSED' ||
        err.code === 'PROTOCOL_CONNECTION_LOST' ||
        err.code === 'ETIMEDOUT'
    ) {
        console.error('Connection error:', err.code);

        return res.status(503).json({
            message: 'Service temporarily unavailable.'
        });
    }

    console.error('Unexpected server error:', {
        method: req.method,
        name: err.name,
        code: err.code
    });

    return res.status(500).json({
        message: 'Internal server error.'
    });
}

module.exports = {
    notFoundHandler,
    errorHandler
};