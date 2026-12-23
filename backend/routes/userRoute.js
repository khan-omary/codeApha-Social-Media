const express = require('express');
const authenticateUser = require('../middleware/authenticateUser');
const uploadProfileImage = require('../middleware/uploadProfileImage');

const {
    getMyProfile,
    updateMyProfile,
    getUserProfile,
    searchProfiles,
    changeProfileImage,
    removeProfileImage
} = require('../controllers/userController');

const { listUserPosts } = require('../controllers/postController');

const router = express.Router();

router.get('/me', authenticateUser, getMyProfile);
router.patch('/me', authenticateUser, updateMyProfile);
router.patch(
    '/me/image',
    authenticateUser,
    uploadProfileImage,
    changeProfileImage
);
router.get('/search', authenticateUser, searchProfiles);
router.get('/:userId/posts', authenticateUser, listUserPosts);
router.get('/:username', authenticateUser, getUserProfile);
router.delete('/me/image', authenticateUser, removeProfileImage);

module.exports = router;