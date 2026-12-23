const pool = require('../config/db');

async function likePost(postId, userId) {
    const [result] = await pool.execute(
        `INSERT INTO likes (post_id, user_id)
         VALUES (?, ?)`,
        [postId, userId]
    );

    return result.affectedRows;
}


async function unlikePost(postId, userId) {
    const [result] = await pool.execute(
        `DELETE FROM likes
         WHERE post_id = ? AND user_id = ?`,
        [postId, userId]
    );

    return result.affectedRows;
}

async function getLikeCount(postId) {
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS likeCount
         FROM likes
         WHERE post_id = ?`,
        [postId]
    );

    return rows[0].likeCount;
}

async function hasUserLiked(postId, userId) {
    const [rows] = await pool.execute(
        `SELECT 1
         FROM likes
         WHERE post_id = ? AND user_id = ?
         LIMIT 1`,
        [postId, userId]
    );

    return rows.length > 0;
}


module.exports = { likePost, unlikePost, getLikeCount, hasUserLiked };