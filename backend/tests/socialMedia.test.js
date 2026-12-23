const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const BASE_URL = 'http://127.0.0.1:4000/api';

const unique = randomBytes(6).toString('hex');

const userA = {
    fullName: 'Test User A',
    username: `test_a_${unique}`,
    email: `test_a_${unique}@example.com`,
    password: randomBytes(18).toString('hex')
};

const userB = {
    fullName: 'Test User B',
    username: `test_b_${unique}`,
    email: `test_b_${unique}@example.com`,
    password: randomBytes(18).toString('hex')
};

let tokenA;
let tokenB;
let userIdA;
let userIdB;
let postId;
let commentId;
let imagePath;

async function request(method, path, body = null, token = null) {
    const headers = {};

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (body !== null && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }

    const response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(15000)
    });

    const text = await response.text();

    let data;

    try {
        data = JSON.parse(text);
    } catch {
        data = { message: text };
    }

    return {
        status: response.status,
        data
    };
}

function checkStatus(response, expected) {
    assert.equal(
        response.status,
        expected,
        `Expected ${expected}, received ${response.status}: ${
            response.data.message || 'Unexpected response'
        }`
    );
}

function createImageForm(buffer, type = 'image/png') {
    const form = new FormData();

    const file = new Blob([buffer], {
        type
    });

    form.append('profileImage', file, 'profile.png');

    return form;
}

test('01 - Reject unauthenticated profile access', async () => {
    const response = await request('GET', '/users/me');

    checkStatus(response, 401);
});

test('02 - Reject invalid token', async () => {
    const response = await request(
        'GET',
        '/users/me',
        null,
        'invalid.token.value'
    );

    checkStatus(response, 401);
});

test('03 - Register first user', async () => {
    const response = await request(
        'POST',
        '/auth/register',
        userA
    );

    checkStatus(response, 201);
});

test('04 - Register second user', async () => {
    const response = await request(
        'POST',
        '/auth/register',
        userB
    );

    checkStatus(response, 201);
});

test('05 - Prevent duplicate registration', async () => {
    const response = await request(
        'POST',
        '/auth/register',
        userA
    );

    checkStatus(response, 409);
});

test('06 - Login first user', async () => {
    const response = await request(
        'POST',
        '/auth/login',
        {
            email: userA.email,
            password: userA.password
        }
    );

    checkStatus(response, 200);

    tokenA = response.data.token;
    userIdA = response.data.user.id;

    assert.ok(tokenA);
    assert.ok(Number(userIdA) > 0);
});

test('07 - Login second user', async () => {
    const response = await request(
        'POST',
        '/auth/login',
        {
            email: userB.email,
            password: userB.password
        }
    );

    checkStatus(response, 200);

    tokenB = response.data.token;
    userIdB = response.data.user.id;

    assert.ok(tokenB);
    assert.ok(Number(userIdB) > 0);
});

test('08 - Reject incorrect password', async () => {
    const response = await request(
        'POST',
        '/auth/login',
        {
            email: userA.email,
            password: 'WrongPassword123456'
        }
    );

    checkStatus(response, 401);
});

test('09 - Get current user profile', async () => {
    const response = await request(
        'GET',
        '/users/me',
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.equal(
        response.data.user.username,
        userA.username
    );

    assert.equal(response.data.user.password, undefined);
    assert.equal(response.data.user.passwordHash, undefined);
    assert.equal(response.data.user.password_hash, undefined);
});

test('10 - Update profile bio', async () => {
    const response = await request(
        'PATCH',
        '/users/me',
        {
            bio: 'Full Stack Developer'
        },
        tokenA
    );

    checkStatus(response, 200);

    const profile = await request(
        'GET',
        '/users/me',
        null,
        tokenA
    );

    checkStatus(profile, 200);

    assert.equal(
        profile.data.user.bio,
        'Full Stack Developer'
    );

    assert.equal(
        profile.data.user.username,
        userA.username
    );
});

test('11 - Get another user profile', async () => {
    const response = await request(
        'GET',
        `/users/${userB.username}`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.equal(
        response.data.user.username,
        userB.username
    );

    assert.equal(response.data.user.email, undefined);
    assert.equal(response.data.user.passwordHash, undefined);
    assert.equal(response.data.user.password_hash, undefined);
});

test('12 - Search users', async () => {
    const response = await request(
        'GET',
        `/users/search?q=${userB.username}`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.ok(Array.isArray(response.data.users));

    assert.ok(
        response.data.users.some(
            user => user.username === userB.username
        )
    );
});

test('13 - Reject empty search', async () => {
    const response = await request(
        'GET',
        '/users/search?q=',
        null,
        tokenA
    );

    checkStatus(response, 400);
});

test('14 - Reject invalid profile image', async () => {
    const form = createImageForm(
        Buffer.from('This is not an image')
    );

    const response = await request(
        'PATCH',
        '/users/me/image',
        form,
        tokenA
    );

    checkStatus(response, 400);
});

test('15 - Reject oversized profile image', async () => {
    const form = createImageForm(
        Buffer.alloc(3 * 1024 * 1024)
    );

    const response = await request(
        'PATCH',
        '/users/me/image',
        form,
        tokenA
    );

    checkStatus(response, 413);
});

test('16 - Upload profile image', async () => {
    const buffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGNkaGhgwAaYsIoOWgkAzIgBEFCQDcoAAAAASUVORK5CYII=',
        'base64'
    );

    const form = createImageForm(buffer);

    const response = await request(
        'PATCH',
        '/users/me/image',
        form,
        tokenA
    );

    checkStatus(response, 200);

    imagePath = response.data.profileImage;

    assert.ok(imagePath);
    assert.match(imagePath, /^\/uploads\/profiles\/[a-f0-9-]+\.webp$/i);
});

test('17 - Verify uploaded profile image', async () => {
    assert.ok(imagePath);

    const response = await fetch(
        `http://127.0.0.1:4000${imagePath}`
    );

    assert.equal(response.status, 200);

    const buffer = Buffer.from(
        await response.arrayBuffer()
    );

    assert.equal(
        buffer.toString('ascii', 8, 12),
        'WEBP'
    );
});

test('18 - Delete profile image', async () => {
    const response = await request(
        'DELETE',
        '/users/me/image',
        null,
        tokenA
    );

    checkStatus(response, 200);

    const profile = await request(
        'GET',
        '/users/me',
        null,
        tokenA
    );

    checkStatus(profile, 200);

    assert.equal(profile.data.user.profileImage, null);
});

test('19 - Reject empty post', async () => {
    const response = await request(
        'POST',
        '/posts',
        {
            content: '   '
        },
        tokenA
    );

    checkStatus(response, 400);
});

test('20 - Create post', async () => {
    const response = await request(
        'POST',
        '/posts',
        {
            content: `سلام نړۍ ${unique}`
        },
        tokenB
    );

    checkStatus(response, 201);

    postId = response.data.postId;

    assert.ok(Number(postId) > 0);
});

test('21 - Get all posts', async () => {
    const response = await request(
        'GET',
        '/posts?page=1&limit=10',
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.ok(Array.isArray(response.data.posts));

    assert.ok(
        response.data.posts.some(
            post => String(post.id) === String(postId)
        )
    );
});

test('22 - Get post by ID', async () => {
    const response = await request(
        'GET',
        `/posts/${postId}`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.equal(
        String(response.data.post.id),
        String(postId)
    );
});

test('23 - Get user posts', async () => {
    const response = await request(
        'GET',
        `/users/${userIdB}/posts`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.ok(
        response.data.posts.some(
            post => String(post.id) === String(postId)
        )
    );
});

test('24 - Reject invalid pagination', async () => {
    const response = await request(
        'GET',
        '/posts?page=1&limit=100',
        null,
        tokenA
    );

    checkStatus(response, 400);
});

test('25 - Prevent editing another user post', async () => {
    const response = await request(
        'PATCH',
        `/posts/${postId}`,
        {
            content: 'Unauthorized update'
        },
        tokenA
    );

    checkStatus(response, 404);
});

test('26 - Prevent deleting another user post', async () => {
    const response = await request(
        'DELETE',
        `/posts/${postId}`,
        null,
        tokenA
    );

    checkStatus(response, 404);
});

test('27 - Update own post', async () => {
    const response = await request(
        'PATCH',
        `/posts/${postId}`,
        {
            content: 'Updated test post'
        },
        tokenB
    );

    checkStatus(response, 200);

    const post = await request(
        'GET',
        `/posts/${postId}`,
        null,
        tokenB
    );

    checkStatus(post, 200);

    assert.equal(
        post.data.post.content,
        'Updated test post'
    );
});

test('28 - Like post', async () => {
    const response = await request(
        'POST',
        `/posts/${postId}/likes`,
        null,
        tokenA
    );

    checkStatus(response, 201);

    assert.equal(response.data.liked, true);
});

test('29 - Prevent duplicate like', async () => {
    const response = await request(
        'POST',
        `/posts/${postId}/likes`,
        null,
        tokenA
    );

    checkStatus(response, 409);
});

test('30 - Get like status', async () => {
    const response = await request(
        'GET',
        `/posts/${postId}/likes`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.equal(response.data.liked, true);
    assert.equal(Number(response.data.likeCount), 1);
});

test('31 - Unlike post', async () => {
    const response = await request(
        'DELETE',
        `/posts/${postId}/likes`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.equal(response.data.liked, false);
});

test('32 - Create comment', async () => {
    const response = await request(
        'POST',
        `/posts/${postId}/comments`,
        {
            content: 'ډېره ښکلې لیکنه ده'
        },
        tokenA
    );

    checkStatus(response, 201);

    commentId = response.data.commentId;

    assert.ok(Number(commentId) > 0);
});

test('33 - Get comments', async () => {
    const response = await request(
        'GET',
        `/posts/${postId}/comments`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.ok(Array.isArray(response.data.comments));

    assert.ok(
        response.data.comments.some(
            comment => String(comment.id) === String(commentId)
        )
    );
});

test('34 - Prevent editing another user comment', async () => {
    const response = await request(
        'PATCH',
        `/comments/${commentId}`,
        {
            content: 'Unauthorized edit'
        },
        tokenB
    );

    checkStatus(response, 404);
});

test('35 - Update own comment', async () => {
    const response = await request(
        'PATCH',
        `/comments/${commentId}`,
        {
            content: 'Updated comment'
        },
        tokenA
    );

    checkStatus(response, 200);
});

test('36 - Delete own comment', async () => {
    const response = await request(
        'DELETE',
        `/comments/${commentId}`,
        null,
        tokenA
    );

    checkStatus(response, 200);
});

test('37 - Prevent self follow', async () => {
    const response = await request(
        'POST',
        `/users/${userIdA}/follow`,
        null,
        tokenA
    );

    checkStatus(response, 400);
});

test('38 - Follow another user', async () => {
    const response = await request(
        'POST',
        `/users/${userIdB}/follow`,
        null,
        tokenA
    );

    checkStatus(response, 201);

    assert.equal(response.data.following, true);
});

test('39 - Get follow status and lists', async () => {
    const status = await request(
        'GET',
        `/users/${userIdB}/follow-status`,
        null,
        tokenA
    );

    checkStatus(status, 200);

    assert.equal(status.data.isFollowing, true);

    const followers = await request(
        'GET',
        `/users/${userIdB}/followers`,
        null,
        tokenA
    );

    checkStatus(followers, 200);

    assert.ok(
        followers.data.followers.some(
            user => String(user.id) === String(userIdA)
        )
    );

    const following = await request(
        'GET',
        `/users/${userIdA}/following`,
        null,
        tokenA
    );

    checkStatus(following, 200);

    assert.ok(
        following.data.following.some(
            user => String(user.id) === String(userIdB)
        )
    );
});

test('40 - Verify personalized news feed', async () => {
    const response = await request(
        'GET',
        '/posts/feed?page=1&limit=10',
        null,
        tokenA
    );

    checkStatus(response, 200);

    const post = response.data.posts.find(
        item => String(item.id) === String(postId)
    );

    assert.ok(post);

    assert.equal(post.likeCount, 0);
    assert.equal(post.commentCount, 0);
    assert.equal(post.isLiked, false);
});

test('41 - Unfollow and verify news feed', async () => {
    const response = await request(
        'DELETE',
        `/users/${userIdB}/follow`,
        null,
        tokenA
    );

    checkStatus(response, 200);

    assert.equal(response.data.following, false);

    const feed = await request(
        'GET',
        '/posts/feed',
        null,
        tokenA
    );

    checkStatus(feed, 200);

    assert.equal(
        feed.data.posts.some(
            post => String(post.id) === String(postId)
        ),
        false
    );
});

test('42 - Delete own post', async () => {
    const response = await request(
        'DELETE',
        `/posts/${postId}`,
        null,
        tokenB
    );

    checkStatus(response, 200);

    const deletedPost = await request(
        'GET',
        `/posts/${postId}`,
        null,
        tokenB
    );

    checkStatus(deletedPost, 404);
});

test('43 - Verify login rate limiter', async t => {
    const express = require('express');
    const { loginLimiter } = require('../middleware/rateLimiter');
    const { once } = require('node:events');

    const app = express();

    app.post('/test', loginLimiter, (req, res) => {
        res.sendStatus(401);
    });

    const server = app.listen(0, '127.0.0.1');

    t.after(() => {
        return new Promise(resolve => server.close(resolve));
    });

    await once(server, 'listening');

    const port = server.address().port;

    for (let i = 1; i <= 6; i++) {
        const response = await fetch(
            `http://127.0.0.1:${port}/test`,
            {
                method: 'POST'
            }
        );

        await response.text();

        if (i <= 5) {
            assert.equal(response.status, 401);
        } else {
            assert.equal(response.status, 429);
        }
    }
});