const Joi = require('joi');

const {
    createPost,
    getAllPosts,
    getPostById,
    updatePost,
    deletePost,
    getNewsFeed,
    getUserPosts
} = require('../models/postModel');

const { findUserById } = require('../models/userModel');

const postSchema = Joi.object({
    content: Joi.string().trim().min(1).max(2000).required()
}).unknown(false).required();

const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).max(100000).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10)
}).unknown(false).required();

const postIdSchema = Joi.object({
    id: Joi.string()
        .pattern(/^[1-9]\d{0,19}$/)
        .custom((value, helpers) => {
            if (BigInt(value) > 18446744073709551615n) {
                return helpers.error('any.invalid');
            }

            return value;
        })
        .required()
}).unknown(false).required();

async function addPost(req, res, next) {
    const { error, value } = postSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const userId = req.user.id;
        const { content } = value;

        const postId = await createPost(userId, content);

        return res.status(201).json({
            message: 'Post created successfully.',
            postId
        });

    } catch (error) {
        return next(error);
    }
}

async function listPosts(req, res, next) {
    const { error, value } = paginationSchema.validate(req.query);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const userId = req.user.id;
        const { page, limit } = value;
        const offset = (page - 1) * limit;

        const posts = await getAllPosts(userId, limit, offset);

        return res.status(200).json({
            posts,
            pagination: {
                page,
                limit,
                count: posts.length
            }
        });

    } catch (error) {
        return next(error);
    }
}

async function getPost(req, res, next) {
    const { error, value } = postIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid post ID.'
        });
    }

    try {
        const userId = req.user.id;

        const post = await getPostById(value.id, userId);

        if (!post) {
            return res.status(404).json({
                message: 'Post not found.'
            });
        }

        return res.status(200).json({
            post
        });

    } catch (error) {
        return next(error);
    }
}

async function editPost(req, res, next) {
    const validation = postIdSchema.validate(req.params);

    if (validation.error) {
        return res.status(400).json({
            message: 'Invalid post ID.'
        });
    }

    const { error, value } = postSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const postId = validation.value.id;
        const userId = req.user.id;
        const { content } = value;

        const affectedRows = await updatePost(
            postId,
            userId,
            content
        );

        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'Post not found or access denied.'
            });
        }

        return res.status(200).json({
            message: 'Post updated successfully.'
        });

    } catch (error) {
        return next(error);
    }
}

async function removePost(req, res, next) {
    const { error, value } = postIdSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: 'Invalid post ID.'
        });
    }

    try {
        const postId = value.id;
        const userId = req.user.id;

        const affectedRows = await deletePost(postId, userId);

        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'Post not found or access denied.'
            });
        }

        return res.status(200).json({
            message: 'Post deleted successfully.'
        });

    } catch (error) {
        return next(error);
    }
}

async function getFeed(req, res, next) {
    const { error, value } = paginationSchema.validate(req.query);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const userId = req.user.id;
        const { page, limit } = value;
        const offset = (page - 1) * limit;

        const posts = await getNewsFeed(userId, limit, offset);

        return res.status(200).json({
            posts,
            pagination: {
                page,
                limit,
                count: posts.length
            }
        });

    } catch (error) {
        return next(error);
    }
}

async function listUserPosts(req, res, next) {
    const profileUserId = Number(req.params.userId);

    if (
        !Number.isSafeInteger(profileUserId) ||
        profileUserId <= 0 ||
        profileUserId > 4294967295
    ) {
        return res.status(400).json({
            message: 'Invalid user ID.'
        });
    }

    const { error, value } = paginationSchema.validate(req.query);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const currentUserId = req.user.id;

        const user = await findUserById(profileUserId);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const { page, limit } = value;
        const offset = (page - 1) * limit;

        const posts = await getUserPosts(
            profileUserId,
            currentUserId,
            limit,
            offset
        );

        return res.status(200).json({
            posts,
            pagination: {
                page,
                limit,
                count: posts.length
            }
        });

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    addPost,
    listPosts,
    getPost,
    editPost,
    removePost,
    getFeed,
    listUserPosts
};