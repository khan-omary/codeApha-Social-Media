const sharp = require('sharp');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

const uploadDir = path.join(
    __dirname,
    '..',
    'uploads',
    'profiles'
);

const allowedFormats = ['jpeg', 'png', 'webp'];

async function saveProfileImage(buffer) {
    let processedImage;

    try {
        const image = sharp(buffer, {
            limitInputPixels: 16000000,
            failOn: 'warning'
        });

        const metadata = await image.metadata();

        if (!allowedFormats.includes(metadata.format)) {
            throw new Error('Unsupported image format.');
        }

        processedImage = await image
            .rotate()
            .resize(400, 400, {
                fit: 'cover',
                position: 'centre'
            })
            .webp({
                quality: 85
            })
            .toBuffer();

    } catch (error) {
        const imageError = new Error('Invalid or unsupported image.');
        imageError.code = 'INVALID_IMAGE';
        throw imageError;
    }

    const fileName = `${randomUUID()}.webp`;
    const filePath = path.join(uploadDir, fileName);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(filePath, processedImage, {
        flag: 'wx'
    });

    return `/uploads/profiles/${fileName}`;
}

async function deleteProfileImage(imagePath) {
    if (!imagePath) {
        return false;
    }

    const pattern = /^\/uploads\/profiles\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.webp$/i;

    if (!pattern.test(imagePath)) {
        throw new Error('Invalid profile image path.');
    }

    const fileName = path.basename(imagePath);
    const filePath = path.join(uploadDir, fileName);

    try {
        await fs.unlink(filePath);
        return true;

    } catch (error) {
        if (error.code === 'ENOENT') {
            return false;
        }

        throw error;
    }
}

module.exports = { saveProfileImage, deleteProfileImage };