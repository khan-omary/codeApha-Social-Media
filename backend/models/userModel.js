const pool = require('../config/db');

async function createUser({ fullName, username, email, passwordHash }) {
    const [result] = await pool.execute(
        `INSERT INTO users (full_name, username, email, password_hash)
         VALUES (?, ?, ?, ?)`,
        [fullName, username, email, passwordHash]
    );

    return result.insertId;
}

async function findUserByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT id, full_name, username, email, password_hash
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0] ?? null;
}

async function findUserByUsername(username) {
    const [rows] = await pool.execute(
        `SELECT id, full_name, username, bio, profile_image, created_at
         FROM users
         WHERE username = ?
         LIMIT 1`,
        [username]
    );

    return rows[0] ?? null;
}

async function findUserById(userId) {
    const [rows] = await pool.execute(
        `SELECT id, full_name, username, bio, profile_image, created_at
         FROM users
         WHERE id = ?
         LIMIT 1`,
        [userId]
    );

    return rows[0] ?? null;
}

async function updateProfile(userId, changes) {
    const allowedFields = {
        fullName: 'full_name',
        username: 'username',
        bio: 'bio'
    };

    const fields = Object.keys(changes);

    if (fields.length === 0) {
        throw new Error('No fields provided.');
    }

    const assignments = [];
    const values = [];

    for (const field of fields) {
        if (!Object.hasOwn(allowedFields, field)) {
            throw new Error('Invalid profile field.');
        }

        assignments.push(`${allowedFields[field]} = ?`);
        values.push(changes[field]);
    }

    values.push(userId);

    const [result] = await pool.execute(
        `UPDATE users
         SET ${assignments.join(', ')}
         WHERE id = ?`,
        values
    );

    return result.affectedRows;
}

async function updateProfileImage(userId, imagePath) {
    const [result] = await pool.execute(
        `UPDATE users
         SET profile_image = ?
         WHERE id = ?`,
        [imagePath, userId]
    );

    return result.affectedRows;
}

async function searchUsers(currentUserId, search, limit, offset) {
    const keyword = `%${search.replace(/[!%_]/g, '!$&')}%`;

    const [rows] = await pool.execute(
        `SELECT
            u.id,
            u.full_name AS fullName,
            u.username,
            u.bio,
            u.profile_image AS profileImage,

            EXISTS (
                SELECT 1
                FROM follows AS f
                WHERE f.follower_id = ?
                AND f.following_id = u.id
            ) AS isFollowing

         FROM users AS u
         WHERE (
            u.full_name LIKE ? ESCAPE '!'
            OR u.username LIKE ? ESCAPE '!'
         )
         AND u.id <> ?
         ORDER BY u.full_name ASC, u.id ASC
         LIMIT ? OFFSET ?`,
        [
            currentUserId,
            keyword,
            keyword,
            currentUserId,
            String(limit),
            String(offset)
        ]
    );

    return rows.map(user => ({
        ...user,
        isFollowing: Number(user.isFollowing) === 1
    }));
}

module.exports = {
    createUser,
    findUserByEmail,
    findUserByUsername,
    findUserById,
    updateProfile,
    updateProfileImage,
    searchUsers
};