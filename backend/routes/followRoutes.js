const express = require('express');

const authenticateUser = require('../middleware/authenticateUser');

const {
    addFollow,
    removeFollow,
    listFollowers,
    listFollowing,
    getFollowStatus
} = require('../controllers/followController');

const router = express.Router();

router.post('/:userId/follow', authenticateUser, addFollow);
router.delete('/:userId/follow', authenticateUser, removeFollow);
router.get('/:userId/followers', authenticateUser, listFollowers);
router.get('/:userId/following', authenticateUser, listFollowing);
router.get('/:userId/follow-status', authenticateUser, getFollowStatus);

module.exports = router;