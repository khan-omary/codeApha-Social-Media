const Joi = require('joi');

const {createComment, getCommentsByPostId,updateComment,deleteComment} = require('../models/commentModel');

const commentSchema = Joi.object({
    content: Joi.string().trim().min(1).max(1000).required()
}).unknown(false).required();

const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10)
}).unknown(false);

async function addComment(req, res, next) {
    const postId = Number(req.params.postId);

    if (!Number.isSafeInteger(postId) || postId <= 0) {
        return res.status(400).json({ message: 'Invalid post ID.'});
    }

    const { error, value } = commentSchema.validate(req.body);

    if (error) {
        return res.status(400).json({ message: error.details[0].message});
    }

    try {
        const userId = req.user.id;
        const { content } = value;

        const commentId = await createComment(postId, userId, content);

        return res.status(201).json({
            message: 'Comment created successfully.',
            commentId
        });

    } catch (error) {
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                message: 'Referenced post or user not found.'
            });
        }

        return next(error);
    }
}


async function getComments(req, res, next) {
    const postId = Number(req.params.postId);

    if (!Number.isSafeInteger(postId) || postId <= 0) {
        return res.status(400).json({
            message: 'Invalid post ID.'
        });
    }

    const { error, value } = paginationSchema.validate(req.query);

    if (error) {
        return res.status(400).json({ message: error.details[0].message});
    }

    try {
        const { page, limit } = value;
        const offset = (page - 1) * limit;
        const comments = await getCommentsByPostId(postId,limit,offset);

        return res.status(200).json({
            page,limit,comments
        });

    } catch (error) {
        return next(error);
    }
}


async function editComment(req, res, next) {
    const commentId = Number(req.params.commentId);

    if (!Number.isSafeInteger(commentId) || commentId <= 0) {
        return res.status(400).json({ message: 'Invalid comment ID.'});
    }

    const { error, value } = commentSchema.validate(req.body);

    if (error) {
        return res.status(400).json({ message: error.details[0].message});
    }

    try {
        const userId = req.user.id;
        const { content } = value;

        const affectedRows = await updateComment(commentId,userId,content);

        if (affectedRows === 0) {
            return res.status(404).json({message: 'Comment not found or access denied.'});
        }

        return res.status(200).json({ message: 'Comment updated successfully.'});

    } catch (error) {
        return next(error);
    }
}


async function removeComment(req, res, next) {
    const commentId = Number(req.params.commentId);

    if (!Number.isSafeInteger(commentId) || commentId <= 0) {
        return res.status(400).json({
            message: 'Invalid comment ID.'
        });
    }

    try {
        const userId = req.user.id;
        const affectedRows = await deleteComment(commentId, userId);
        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'Comment not found or access denied.'
            });
        }

        return res.status(200).json({
            message: 'Comment deleted successfully.'
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { addComment, getComments , editComment, removeComment};