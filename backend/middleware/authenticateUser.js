const jwt = require('jsonwebtoken');

const { findUserById } = require('../models/userModel');

if (!process.env.JWT_SECRET?.trim()) {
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

        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });

        if (
            typeof decoded.sub !== 'string' ||
            !/^[1-9]\d*$/.test(decoded.sub) ||
            !Number.isInteger(decoded.exp)
        ) {
            return res.status(401).json({
                message: 'Invalid token.'
            });
        }

        const userId = Number(decoded.sub);

        if (!Number.isSafeInteger(userId) || userId > 4294967295) {
            return res.status(401).json({
                message: 'Invalid user ID.'
            });
        }

        const user = await findUserById(userId);

        if (!user) {
            return res.status(401).json({
                message: 'User not found.'
            });
        }

        req.user = user;

        return next();

    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({
                message: 'Token has expired.'
            });
        }

        if (
            err.name === 'JsonWebTokenError' ||
            err.name === 'NotBeforeError'
        ) {
            return res.status(401).json({
                message: 'Invalid token.'
            });
        }

        return next(err);
    }
}

module.exports = authenticateUser;