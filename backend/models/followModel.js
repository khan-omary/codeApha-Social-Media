const pool = require('../config/db');

async function followUser(followerId, followingId) {
    const [result] = await pool.execute(
        `INSERT INTO follows (follower_id, following_id)
         VALUES (?, ?)`,
        [followerId, followingId]
    );

    return result.affectedRows;
}

async function unfollowUser(followerId, followingId) {
    const [result] = await pool.execute(
        `DELETE FROM follows
         WHERE follower_id = ? AND following_id = ?`,
        [followerId, followingId]
    );

    return result.affectedRows;
}

async function getFollowers(userId, limit, offset) {
    const [rows] = await pool.execute(
        `SELECT
            u.id,
            u.full_name AS fullName,
            u.username,
            u.profile_image AS profileImage,
            f.created_at AS followedAt
         FROM follows AS f
         INNER JOIN users AS u
            ON f.follower_id = u.id
         WHERE f.following_id = ?
         ORDER BY f.created_at DESC, f.follower_id DESC
         LIMIT ? OFFSET ?`,
        [userId, String(limit), String(offset)]
    );
    return rows;
}


async function getFollowing(userId, limit, offset) {
    const [rows] = await pool.execute(
        `SELECT
            u.id,
            u.full_name AS fullName,
            u.username,
            u.profile_image AS profileImage,
            f.created_at AS followedAt
         FROM follows AS f
         INNER JOIN users AS u
            ON f.following_id = u.id
         WHERE f.follower_id = ?
         ORDER BY f.created_at DESC, f.following_id DESC
         LIMIT ? OFFSET ?`,
        [userId, String(limit), String(offset)]
    );

    return rows;
}

async function getFollowersCount(userId) {
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS followersCount
         FROM follows
         WHERE following_id = ?`,
        [userId]
    );

    return rows[0].followersCount;
}

async function getFollowingCount(userId) {
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS followingCount
         FROM follows
         WHERE follower_id = ?`,
        [userId]
    );

    return rows[0].followingCount;
}


async function isFollowing(followerId, followingId) {
    const [rows] = await pool.execute(
        `SELECT 1
         FROM follows
         WHERE follower_id = ? AND following_id = ?
         LIMIT 1`,
        [followerId, followingId]
    );

    return rows.length > 0;
}


async function getNewsFeed(userId, limit, offset) {
    const [rows] = await pool.execute(
        `SELECT
            p.id,
            p.content,
            p.created_at AS createdAt,
            p.updated_at AS updatedAt,
            u.id AS userId,
            u.full_name AS fullName,
            u.username,
            u.profile_image AS profileImage
         FROM posts AS p
         INNER JOIN users AS u
            ON p.user_id = u.id
         WHERE p.user_id = ?
            OR EXISTS (
                SELECT 1
                FROM follows AS f
                WHERE f.follower_id = ?
                AND f.following_id = p.user_id
            )
         ORDER BY p.created_at DESC, p.id DESC
         LIMIT ? OFFSET ?`,
        [userId, userId, String(limit), String(offset)]
    );

    return rows;
}

module.exports = { followUser, unfollowUser, getFollowers, getFollowing, getFollowersCount, getFollowingCount, isFollowing, getNewsFeed };