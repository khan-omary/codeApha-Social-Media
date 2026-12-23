const express = require('express');
const helmet = require('helmet');
const multer = require('multer');
const path = require('node:path');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoute');
const postRoutes = require('./routes/postRoute');
const commentRoutes = require('./routes/commentRoutes');
const followRoutes = require('./routes/followRoutes');

const app = express();

const PORT = Number(process.env.PORT || 4000);
const frontendPath = path.join(__dirname, '..', 'frontend');
const profilePath = path.join(__dirname, 'uploads', 'profiles');

if (!process.env.JWT_SECRET?.trim()) {
    throw new Error('JWT_SECRET is not configured.');
}

app.disable('x-powered-by');

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'blob:'],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            upgradeInsecureRequests:
                process.env.NODE_ENV === 'production' ? [] : null
        }
    }
}));

app.use(express.json({
    limit: '100kb'
}));

app.use(
    '/uploads/profiles',
    express.static(profilePath, {
        dotfiles: 'deny',
        index: false,
        maxAge: '1d',
        setHeaders: (res) => {
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.setHeader(
                'Cross-Origin-Resource-Policy',
                'same-origin'
            );
        }
    })
);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/users', followRoutes);

app.use('/api', (req, res) => {
    return res.status(404).json({
        message: 'Route not found.'
    });
});

app.use(
    express.static(frontendPath, {
        dotfiles: 'deny',
        index: 'index.html',
        maxAge: 0
    })
);

app.use((req, res) => {
    return res.status(404).json({
        message: 'Page not found.'
    });
});

app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (process.env.NODE_ENV !== 'production') {
        console.error('--------------------------------');
        console.error('Request:', req.method, req.path);
        console.error('Error name:', err.name);
        console.error('Error code:', err.code);
        console.error('Error message:', err.message);
        console.error('Error location:', err.stack?.split('\n')[1]);
        console.error('--------------------------------');
    } else {
        console.error('Server error:', err.code || err.name);
    }

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({
                message: 'Image size must not exceed 2 MB.'
            });
        }

        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                message: 'Only one image is allowed.'
            });
        }

        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({
                message: 'Invalid file field.'
            });
        }

        if (err.code === 'LIMIT_FIELD_COUNT') {
            return res.status(400).json({
                message: 'Unexpected form fields.'
            });
        }

        return res.status(400).json({
            message: 'Invalid file upload.'
        });
    }

    if (err.code === 'INVALID_IMAGE_TYPE') {
        return res.status(400).json({
            message: 'Only JPEG, PNG and WebP images are allowed.'
        });
    }

    if (err.code === 'INVALID_IMAGE') {
        return res.status(400).json({
            message: 'Invalid or unsupported image.'
        });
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

    return res.status(500).json({
        message: 'Internal server error.'
    });
});
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`http://localhost:${PORT}`);
});
