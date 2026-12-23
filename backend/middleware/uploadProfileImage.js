const multer = require('multer');

const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

const upload = multer({storage: multer.memoryStorage(),

    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1,
        fields: 0
    },

    fileFilter(req, file, callback) {
        if (!allowedTypes.includes(file.mimetype)) {
            const error = new Error('Invalid image type.');
            error.code = 'INVALID_IMAGE_TYPE';
            return callback(error);
        }
        return callback(null, true);
    }
});

module.exports = upload.single('profileImage');