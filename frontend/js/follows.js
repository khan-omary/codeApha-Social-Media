import { api } from './api.js';
import { el, button, same, handleApiError, pager, identity, modal } from './utils.js';

const changed = new Map();

function state(node, value) {
    node.textContent = value ? 'Following' : 'Follow';
    node.setAttribute('aria-pressed', String(value));
    node.className = value ? 'follow outline' : 'follow primary';
}

export function followButton(id, initial) {
    const key = String(id);
    const node = button('', '', async () => {
        const active = node.getAttribute('aria-pressed') === 'true';
        if (active && !confirm('Stop following this person?')) return;
        node.disabled = true;
        try {
            const path = '/users/' + key + '/follow';
            const result = active ? await api.delete(path) : await api.post(path);
            sync(result.following ?? !active);
        } catch (err) {
            if ((!active && err.status === 409) || (active && err.status === 404)) sync(!active);
            else handleApiError(err);
        } finally {
            node.disabled = false;
        }
    });
    function sync(next) {
        changed.set(key, next);
        for (const item of document.querySelectorAll('[data-follow]')) {
            if (item.dataset.follow === key) state(item, next);
        }
        window.dispatchEvent(new CustomEvent('follow-change', { detail: { id, key, next } }));
    }
    node.dataset.follow = key;
    state(node, changed.get(key) ?? Boolean(initial));
    return node;
}

export function person(user, me) {
    const row = el('div', 'row person');
    row.append(identity(user, null, 'sm'));
    if (!same(user.id, me.id) && user.isFollowing !== undefined)
        row.append(followButton(user.id, user.isFollowing));
    return row;
}

export function peopleList(user, me, kind) {
    const body = el('div');
    modal(kind === 'following' ? 'Following' : 'Followers', body);
    pager(
        body,
        async (page, size) => {
            const res = await api.get(
                '/users/' + user.id + '/' + kind + '?page=' + page + '&limit=' + size,
            );
            return res[kind].map((u) =>
                same(user.id, me.id) && kind === 'following' ? { ...u, isFollowing: true } : u,
            );
        },
        (u) => person(u, me),
        'No one here yet.',
    );
}
