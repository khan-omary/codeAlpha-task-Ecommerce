const multer = require('multer');

const allowedTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp'
]);

const storage = multer.memoryStorage();

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 2
    },

    fileFilter: (req, file, callback) => {
        if (!allowedTypes.has(file.mimetype)) {
            const error = new Error('INVALID_IMAGE_TYPE');
            return callback(error);
        }

        callback(null, true);
    }
});

function uploadProductImage(req, res, next) {
    upload.single('image')(req, res, (err) => {

        if (err instanceof multer.MulterError) {

            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(413).json({
                    message: 'Image must not exceed 5MB.'
                });
            }

            return res.status(400).json({
                message: 'Invalid image upload.'
            });
        }

        if (err && err.message === 'INVALID_IMAGE_TYPE') {
            return res.status(415).json({
                message: 'Only JPEG, PNG and WebP images are allowed.'
            });
        }

        if (err) {
            console.error('Image upload failed:', err.code || err.name);

            return res.status(500).json({
                message: 'Unable to upload image.'
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: 'Product image is required.'
            });
        }

        return next();
    });
}

module.exports = uploadProductImage;