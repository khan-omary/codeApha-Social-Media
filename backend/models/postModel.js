const pool = require('../config/db');

const postSelectQuery = `
    SELECT
        p.id,
        p.content,
        p.created_at AS createdAt,
        p.updated_at AS updatedAt,
        u.id AS userId,
        u.full_name AS fullName,
        u.username,
        u.profile_image AS profileImage,

        (
            SELECT COUNT(*)
            FROM likes AS l
            WHERE l.post_id = p.id
        ) AS likeCount,

        (
            SELECT COUNT(*)
            FROM comments AS c
            WHERE c.post_id = p.id
        ) AS commentCount,

        EXISTS (
            SELECT 1
            FROM likes AS l
            WHERE l.post_id = p.id
            AND l.user_id = ?
        ) AS isLiked

    FROM posts AS p
    INNER JOIN users AS u
        ON p.user_id = u.id
`;

const postPaginationQuery = `
    ORDER BY p.created_at DESC, p.id DESC
    LIMIT ? OFFSET ?
`;

function formatPost(post) {
    return {
        ...post,
        likeCount: Number(post.likeCount),
        commentCount: Number(post.commentCount),
        isLiked: Number(post.isLiked) === 1
    };
}

async function createPost(userId, content) {
    const [result] = await pool.execute(
        `INSERT INTO posts (user_id, content)
         VALUES (?, ?)`,
        [userId, content]
    );

    return result.insertId;
}

async function getAllPosts(userId, limit, offset) {
    const [rows] = await pool.execute(
        `${postSelectQuery}
         ${postPaginationQuery}`,
        [userId, String(limit), String(offset)]
    );

    return rows.map(formatPost);
}

async function getPostById(postId, userId) {
    const [rows] = await pool.execute(
        `${postSelectQuery}
         WHERE p.id = ?
         LIMIT 1`,
        [userId, postId]
    );

    return rows.length ? formatPost(rows[0]) : null;
}

async function updatePost(postId, userId, content) {
    const [result] = await pool.execute(
        `UPDATE posts
         SET content = ?
         WHERE id = ? AND user_id = ?`,
        [content, postId, userId]
    );

    return result.affectedRows;
}

async function deletePost(postId, userId) {
    const [result] = await pool.execute(
        `DELETE FROM posts
         WHERE id = ? AND user_id = ?`,
        [postId, userId]
    );

    return result.affectedRows;
}

async function getNewsFeed(userId, limit, offset) {
    const [rows] = await pool.execute(
        `${postSelectQuery}
         WHERE p.user_id = ?
            OR EXISTS (
                SELECT 1
                FROM follows AS f
                WHERE f.follower_id = ?
                AND f.following_id = p.user_id
            )
         ${postPaginationQuery}`,
        [
            userId,
            userId,
            userId,
            String(limit),
            String(offset)
        ]
    );

    return rows.map(formatPost);
}

async function getUserPosts(profileUserId, currentUserId, limit, offset) {
    const [rows] = await pool.execute(
        `${postSelectQuery}
         WHERE p.user_id = ?
         ${postPaginationQuery}`,
        [
            currentUserId,
            profileUserId,
            String(limit),
            String(offset)
        ]
    );

    return rows.map(formatPost);
}

module.exports = {createPost, getAllPosts,getPostById, updatePost, deletePost, getNewsFeed, getUserPosts};