const pool = require('../config/db');

async function createComment(postId, userId, content) {
    const [result] = await pool.execute(`
        insert into comments (post_id, user_id, content)
        values (?, ?, ?)`, [postId, userId, content]);
        return result.insertId;
}

async function getCommentsByPostId(postId, limit, offset) {
    const [rows] = await pool.execute(
        `SELECT
            c.id,
            c.content,
            c.created_at AS createdAt,
            u.id AS userId,
            u.full_name AS fullName,
            u.username,
            u.profile_image AS profileImage
         FROM comments AS c
         INNER JOIN users AS u
            ON c.user_id = u.id
         WHERE c.post_id = ?
         ORDER BY c.created_at DESC, c.id DESC
         LIMIT ? OFFSET ?`,
        [postId, String(limit), String(offset)]
    );

    return rows;
}


async function updateComment(commentId, userId, content) {
    const [result] = await pool.execute(
        `UPDATE comments
         SET content = ?
         WHERE id = ? AND user_id = ?`,
        [content, commentId, userId]
    );

    return result.affectedRows;
}

async function deleteComment(commentId, userId) {
    const [result] = await pool.execute(
        `DELETE FROM comments
         WHERE id = ? AND user_id = ?`,
        [commentId, userId]
    );

    return result.affectedRows;
}

module.exports = {createComment, getCommentsByPostId, updateComment, deleteComment}
