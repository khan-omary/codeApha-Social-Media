const express = require('express');

const authenticateUser = require('../middleware/authenticateUser');

const {
    addPost,
    listPosts,
    getPost,
    editPost,
    removePost,
    getFeed
} = require('../controllers/postController');

const {
    addComment,
    getComments
} = require('../controllers/commentController');

const {
    addLike,
    removeLike,
    getLikeStatus
} = require('../controllers/likeController');

const router = express.Router();

router.get('/feed', authenticateUser, getFeed);
router.post('/', authenticateUser, addPost);
router.get('/', authenticateUser, listPosts);
router.get('/:id', authenticateUser, getPost);
router.patch('/:id', authenticateUser, editPost);
router.delete('/:id', authenticateUser, removePost);
router.post('/:postId/comments', authenticateUser, addComment);
router.get('/:postId/comments', authenticateUser, getComments);
router.post('/:postId/likes', authenticateUser, addLike);
router.delete('/:postId/likes', authenticateUser, removeLike);
router.get('/:postId/likes', authenticateUser, getLikeStatus);


module.exports = router;