const express = require('express');

const { editComment, removeComment} = require('../controllers/commentController');
const authenticateUser = require('../middleware/authenticateUser');

const router = express.Router();

router.patch('/:commentId', authenticateUser, editComment);
router.delete('/:commentId', authenticateUser, removeComment);

module.exports = router;