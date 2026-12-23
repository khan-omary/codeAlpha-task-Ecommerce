const sharp = require('sharp');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

const uploadDirectory = path.join(
    __dirname,
    '..',
    'uploads',
    'products'
);

const allowedFormats = new Set([
    'jpeg',
    'png',
    'webp'
]);

const maxPixels = 25_000_000;

// Create upload directory
async function ensureUploadDirectory() {
    await fs.mkdir(uploadDirectory, {
        recursive: true
    });
}

// Validate and process image
async function processImage(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error('INVALID_IMAGE');
    }

    if (buffer.length > 5 * 1024 * 1024) {
        throw new Error('IMAGE_TOO_LARGE');
    }

    try {
        const image = sharp(buffer, {
            limitInputPixels: maxPixels,
            failOn: 'warning'
        });

        const metadata = await image.metadata();

        if (!allowedFormats.has(metadata.format)) {
            throw new Error('INVALID_IMAGE');
        }

        if (!metadata.width || !metadata.height) {
            throw new Error('INVALID_IMAGE');
        }

        if (metadata.pages > 1) {
            throw new Error('INVALID_IMAGE');
        }

        return await image
            .rotate()
            .resize({
                width: 1200,
                height: 1200,
                fit: 'inside',
                withoutEnlargement: true
            })
            .webp({
                quality: 85
            })
            .toBuffer();

    } catch {
        throw new Error('INVALID_IMAGE');
    }
}

// Save product image
async function saveProductImage(buffer) {
    const processedImage = await processImage(buffer);

    await ensureUploadDirectory();

    const fileName = `${randomUUID()}.webp`;

    const filePath = path.join(
        uploadDirectory,
        fileName
    );

    await fs.writeFile(filePath, processedImage, {
        flag: 'wx'
    });

    return `/uploads/products/${fileName}`;
}

// Delete product image
async function deleteProductImage(imagePath) {
    if (!imagePath) {
        return;
    }

    const validPath =
        /^\/uploads\/products\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/;

    if (typeof imagePath !== 'string' ||
        !validPath.test(imagePath)) {
        throw new Error('INVALID_IMAGE_PATH');
    }

    const fileName = path.basename(imagePath);

    const filePath = path.join(
        uploadDirectory,
        fileName
    );

    try {
        await fs.unlink(filePath);
    } catch (err) {
        if (err.code !== 'ENOENT') {
            throw err;
        }
    }
}

module.exports = {
    saveProductImage,
    deleteProductImage
};