const {likePost, unlikePost, getLikeCount, hasUserLiked } = require('../models/likeModel');

async function addLike(req, res, next) {
    const postId = Number(req.params.postId);

    if(!Number.isSafeInteger(postId) || postId <= 0){
        return res.status(400).json({ message: 'Invalid post ID.'})
    }
    try {
        const userId = req.user.id;
        await likePost(postId, userId);
        return res.status(201).json({
            message: 'Post liked successfully.',
            liked: true
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'You already liked this post.',
                liked: true
            });
        }
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                message: 'Post or user not found.'})
        }
        return next(error);
    }
}


async function removeLike(req, res, next) {
    const postId = Number(req.params.postId);

    if (!Number.isSafeInteger(postId) || postId <= 0) {
        return res.status(400).json({message: 'Invalid post ID.'})
    }

    try {
        const userId = req.user.id;
        const affectedRows = await unlikePost(postId, userId);

        if (affectedRows === 0) {
            return res.status(404).json({message: 'Like not found.', liked: false});
        }
        return res.status(200).json({
            message: 'Like removed successfully.',
            liked: false
        });
    } catch (error) {
        return next(error);
    }
}


async function getLikeStatus(req, res, next) {
    const postId = Number(req.params.postId);

    if (!Number.isSafeInteger(postId) || postId <= 0) {
        return res.status(400).json({message: 'Invalid post ID.'})
    }
    try {
        const userId = req.user.id;
        const [likeCount, liked] = await Promise.all([getLikeCount(postId), hasUserLiked(postId, userId)]);

        return res.status(200).json({likeCount, liked})
    } catch (error) {
        return next(error);
    }
}
module.exports = {addLike, removeLike, getLikeStatus}