const Joi = require('joi');

const {
    updateProfile,
    findUserByUsername,
    findUserById,
    searchUsers,
    updateProfileImage
} = require('../models/userModel');

const {
    saveProfileImage,
    deleteProfileImage
} = require('../services/imageService');

const updateSchema = Joi.object({
    fullName: Joi.string().trim().min(2).max(100),
    username: Joi.string().trim().lowercase()
        .pattern(/^[a-z0-9_]{3,30}$/),
    bio: Joi.string().trim().max(255).allow('', null)
}).min(1).unknown(false).required();

const usernameSchema = Joi.object({
    username: Joi.string().trim().lowercase()
        .pattern(/^[a-z0-9_]{3,30}$/).required()
}).unknown(false).required();

const searchSchema = Joi.object({
    q: Joi.string().trim().min(1).max(100).required(),
    page: Joi.number().integer().min(1).max(100000).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10)
}).unknown(false).required();

function formatUser(user) {
    return {
        id: user.id,
        fullName: user.full_name ?? user.fullName,
        username: user.username,
        bio: user.bio,
        profileImage: user.profile_image ?? user.profileImage ?? null,
        createdAt: user.created_at ?? user.createdAt
    };
}

function getMyProfile(req, res) {
    return res.status(200).json({
        user: formatUser(req.user)
    });
}

async function updateMyProfile(req, res, next) {
    const { error, value } = updateSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const userId = req.user.id;

        await updateProfile(userId, value);

        return res.status(200).json({
            message: 'Profile updated successfully.'
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Username already exists.'
            });
        }

        return next(error);
    }
}

async function getUserProfile(req, res, next) {
    const { error, value } = usernameSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid username.'
        });
    }

    try {
        const user = await findUserByUsername(value.username);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        return res.status(200).json({
            user: formatUser(user)
        });

    } catch (error) {
        return next(error);
    }
}

async function searchProfiles(req, res, next) {
    const { error, value } = searchSchema.validate(req.query);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const currentUserId = req.user.id;
        const { q, page, limit } = value;
        const offset = (page - 1) * limit;

        const users = await searchUsers(
            currentUserId,
            q,
            limit,
            offset
        );

        return res.status(200).json({
            users,
            pagination: {
                page,
                limit,
                count: users.length
            }
        });

    } catch (error) {
        return next(error);
    }
}

async function changeProfileImage(req, res, next) {
    if (!req.file || !req.file.buffer) {
        return res.status(400).json({
            message: 'Profile image is required.'
        });
    }

    const userId = req.user.id;
    let newImagePath = null;

    try {
        const user = await findUserById(userId);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const oldImagePath =
            user.profile_image ?? user.profileImage ?? null;

        newImagePath = await saveProfileImage(req.file.buffer);

        const affectedRows = await updateProfileImage(
            userId,
            newImagePath
        );

        if (affectedRows === 0) {
            await deleteProfileImage(newImagePath);

            return res.status(404).json({
                message: 'User not found.'
            });
        }

        if (oldImagePath && oldImagePath !== newImagePath) {
            try {
                await deleteProfileImage(oldImagePath);
            } catch (cleanupError) {
                console.error(
                    'Old image cleanup failed:',
                    cleanupError.code || cleanupError.name
                );
            }
        }

        return res.status(200).json({
            message: 'Profile image updated successfully.',
            profileImage: newImagePath
        });

    } catch (error) {
        if (error.code === 'INVALID_IMAGE') {
            return res.status(400).json({
                message: 'Invalid or unsupported image.'
            });
        }

        if (newImagePath) {
            try {
                const currentUser = await findUserById(userId);

                const currentImage =
                    currentUser?.profile_image ??
                    currentUser?.profileImage ??
                    null;

                if (currentImage !== newImagePath) {
                    await deleteProfileImage(newImagePath);
                }
            } catch (cleanupError) {
                console.error(
                    'Image cleanup failed:',
                    cleanupError.code || cleanupError.name
                );
            }
        }

        return next(error);
    }
}

async function removeProfileImage(req, res, next) {
    try {
        const userId = req.user.id;

        const user = await findUserById(userId);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const imagePath =
            user.profile_image ?? user.profileImage ?? null;

        if (!imagePath) {
            return res.status(404).json({
                message: 'No profile image found.'
            });
        }

        const affectedRows = await updateProfileImage(
            userId,
            null
        );

        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'Profile image not found.'
            });
        }

        try {
            await deleteProfileImage(imagePath);
        } catch (cleanupError) {
            console.error(
                'Profile image cleanup failed:',
                cleanupError.code || cleanupError.name
            );
        }

        return res.status(200).json({
            message: 'Profile image removed successfully.',
            profileImage: null
        });

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getMyProfile,
    updateMyProfile,
    getUserProfile,
    searchProfiles,
    changeProfileImage,
    removeProfileImage
};