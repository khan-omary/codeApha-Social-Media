const Joi = require('joi');
const {
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing,
    getFollowersCount,
    getFollowingCount,
    isFollowing
} = require('../models/followModel');

const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10)
}).unknown(false);

async function addFollow(req, res, next) {
    const followingId = Number(req.params.userId);

    if (!Number.isSafeInteger(followingId) || followingId <= 0) {
        return res.status(400).json({
            message: 'Invalid user ID.'
        });
    }

    try {
        const followerId = Number(req.user.id);

        if (followerId === followingId) {
            return res.status(400).json({
                message: 'You cannot follow yourself.'
            });
        }

        await followUser(followerId, followingId);

        return res.status(201).json({
            message: 'User followed successfully.',
            following: true
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'You are already following this user.',
                following: true
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        return next(error);
    }
}
async function removeFollow(req, res, next) {
    const followingId = Number(req.params.userId);

    if (!Number.isSafeInteger(followingId) || followingId <= 0) {
        return res.status(400).json({
            message: 'Invalid user ID.'
        });
    }

    try {
        const followerId = Number(req.user.id);

        if (followerId === followingId) {
            return res.status(400).json({
                message: 'You cannot unfollow yourself.'
            });
        }

        const affectedRows = await unfollowUser(
            followerId,
            followingId
        );

        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'You are not following this user.',
                following: false
            });
        }

        return res.status(200).json({
            message: 'User unfollowed successfully.',
            following: false
        });

    } catch (error) {
        return next(error);
    }
}


async function listFollowers(req, res, next) {
    const userId = Number(req.params.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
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
        const { page, limit } = value;
        const offset = (page - 1) * limit;
        const followers = await getFollowers(userId, limit, offset);
        return res.status(200).json({page,limit,followers});
    } catch (error) {
        return next(error);
    }
}

async function listFollowing(req, res, next) {
    const userId = Number(req.params.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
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
        const { page, limit } = value;
        const offset = (page - 1) * limit;

        const following = await getFollowing(userId, limit, offset);

        return res.status(200).json({
            page,
            limit,
            following
        });

    } catch (error) {
        return next(error);
    }
}


async function getFollowStatus(req, res, next) {
    const userId = Number(req.params.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(400).json({
            message: 'Invalid user ID.'
        });
    }

    try {
        const currentUserId = Number(req.user.id);

        const [followersCount, followingCount, followed] =
            await Promise.all([
                getFollowersCount(userId),
                getFollowingCount(userId),
                isFollowing(currentUserId, userId)
            ]);

        return res.status(200).json({
            followersCount,
            followingCount,
            isFollowing: followed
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
            page,
            limit,
            posts
        });

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    addFollow,
    removeFollow,
    listFollowers,
    listFollowing,
    getFollowStatus
};