import { api } from './api.js';
import {
    el,
    button,
    createAvatar,
    modal,
    same,
    formatDate,
    handleApiError,
    logout,
    confirmAction,
} from './utils.js';
import { followButton, peopleList } from './follows.js';
import { timeline } from './posts.js';

function edit(me) {
    const form = el('form', 'stack');
    for (const [name, label, max] of [
        ['fullName', 'Full name', 100],
        ['username', 'Username', 30],
        ['bio', 'Bio', 255],
    ]) {
        const wrap = el('label', 'field', label);
        const field = el(name === 'bio' ? 'textarea' : 'input');
        field.value = me[name] || '';
        field.name = name;
        field.required = name !== 'bio';
        field.maxLength = max;
        field.dir = 'auto';
        if (name === 'username') field.pattern = '[a-zA-Z0-9_]{3,30}';
        wrap.append(field);
        form.append(wrap);
    }
    const save = el('button', 'primary', 'Save changes');
    const error = el('p', 'error');
    form.append(error, save);
    modal('Edit profile', form);
    form.onsubmit = async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        data.username = data.username.trim().toLowerCase();
        if (['me', 'search'].includes(data.username)) {
            error.textContent = 'Choose a different username.';
            return;
        }
        save.disabled = true;
        try {
            await api.patch('/users/me', data);
            location.replace('profile.html');
        } catch (err) {
            error.textContent = err.message;
            save.disabled = false;
        }
    };
}

function photo(me) {
    const body = el('div', 'stack');
    const picker = el('input');
    picker.type = 'file';
    picker.accept = 'image/jpeg,image/png,image/webp';
    picker.setAttribute('aria-label', 'Profile image');
    const preview = createAvatar(me, 'xl');
    const error = el('p', 'error');
    const upload = button('Upload photo', 'primary', async () => {
        const data = new FormData();
        data.append('profileImage', picker.files[0]);
        upload.disabled = picker.disabled = remove.disabled = true;
        try {
            await api.patch('/users/me/image', data);
            location.reload();
        } catch (err) {
            error.textContent = err.message;
            upload.disabled = picker.disabled = remove.disabled = false;
        }
    });
    upload.disabled = true;
    const remove = button('Remove photo', 'quiet red', () =>
        confirmAction('Remove photo?', async () => {
            await api.delete('/users/me/image');
            location.reload();
        }),
    );
    picker.onchange = () => {
        const file = picker.files[0];
        upload.disabled = true;
        if (!file) return;
        if (!picker.accept.split(',').includes(file.type) || file.size > 2097152) {
            error.textContent = 'Choose a JPG, PNG or WebP up to 2 MB.';
            return;
        }
        error.textContent = '';
        const img = el('img');
        const url = URL.createObjectURL(file);
        img.onload = () => URL.revokeObjectURL(url);
        img.onerror = () => {
            URL.revokeObjectURL(url);
            error.textContent = 'Could not read this image.';
            upload.disabled = true;
        };
        img.src = url;
        preview.replaceChildren(img);
        upload.disabled = false;
    };
    body.append(preview, el('small', '', 'JPG, PNG or WebP · up to 2 MB'), picker, error, upload);
    if (me.profileImage) body.append(remove);
    modal('Profile photo', body);
}

export async function profile(main, me) {
    const params = new URLSearchParams(location.search);
    const name = params.get('username');
    const user =
        !name || name === me.username
            ? me
            : (await api.get('/users/' + encodeURIComponent(name))).user;
    const own = same(user.id, me.id);
    const path = '/users/' + user.id;
    const status = await api.get(path + '/follow-status');
    const panel = el('section', 'card profile');
    const row = el('div', 'row');
    const tools = el('div', 'end');
    if (own) tools.append(button('Edit profile', 'outline', () => edit(me), 'pen'));
    else tools.append(followButton(user.id, status.isFollowing));
    row.append(createAvatar(user, 'xl'), tools);
    const bio = el('p', 'user-text', user.bio || '');
    bio.dir = 'auto';
    const title = el('h1', '', user.fullName);
    title.dir = 'auto';
    panel.append(row, title, el('small', '', '@' + user.username), bio);
    if (user.createdAt) panel.append(el('small', '', 'Joined ' + formatDate(user.createdAt)));
    const stats = el('div', 'stats');
    const total = el('strong', '', status.followersCount);
    const following = el('strong', '', status.followingCount);
    for (const [type, counter] of [
        ['followers', total],
        ['following', following],
    ]) {
        const link = button(' ' + type, '', () => peopleList(user, me, type));
        link.prepend(counter);
        stats.append(link);
    }
    window.addEventListener('follow-change', async () => {
        try {
            const updated = await api.get(path + '/follow-status');
            total.textContent = updated.followersCount;
            following.textContent = updated.followingCount;
        } catch (e) {
            handleApiError(e);
        }
    });
    panel.append(stats);
    if (own) {
        const controls = el('div', 'row');
        controls.append(
            button('Profile photo', 'link', () => photo(me), 'photo'),
            button('Sign out', 'quiet mobile-only', logout, 'exit'),
        );
        panel.append(controls);
    }
    const list = el('div');
    main.replaceChildren(panel, el('h2', 'sectionTitle', 'Posts'), list);
    timeline(list, me, path + '/posts', 'No posts yet.');
}
