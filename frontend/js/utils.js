import { getImageUrl, removeToken, isAuthenticated } from './api.js';

const paths = {
    home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
    compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16 8l-2 6-6 2 2-6Z',
    person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2',
    people: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21a7 6 0 0 1 14 0 M17 5q6 3 0 7m1 4q4 1 4 5',
    pen: 'M14 5l5 5 M3 21l2-6L17 3q1-1 2 0l2 2q1 1 0 2L9 19Z M14 21h7',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    moon: 'M21 14A9.4 9.4 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    exit: 'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',
    heart: 'M12 21 4 13C-2 6 6 0 12 6 18 0 26 6 20 13Z',
    comment: 'M21 11a9 8 0 0 1-9 8q-2 0-4-.6L3 21l1.1-5.4A9 8 0 1 1 21 11Z',
    more: 'M5 12h.1M12 12h.1M19 12h.1',
    close: 'M6 6l12 12M18 6 6 18',
    eye: 'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    hide: 'M3 3l18 18M3 10l-1 2q6 10 14 6M8 6q8-4 14 6l-2 3',
    send: 'M3 3l19 9-19 9 3-9ZM6 12h15',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    refresh: 'M20 9a8 8 0 1 0 0 6M20 3v6h-6',
    photo: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
};

export function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', paths[name]);
    if (name === 'more') path.setAttribute('stroke-width', 3.5);
    svg.append(path);
    return svg;
}

export function el(tag, cls = '', text) {
    const item = document.createElement(tag);
    item.className = cls;
    if (text != null) item.textContent = text;
    return item;
}

export function button(text, cls, action, symbol) {
    const item = el('button', cls, text);
    item.type = 'button';
    if (symbol) item.prepend(icon(symbol));
    item.onclick = action;
    return item;
}

export function iconButton(label, symbol, action) {
    const item = button('', 'icon-btn', action, symbol);
    item.title = label;
    item.setAttribute('aria-label', label);
    return item;
}

export function showToast(message, type = 'success') {
    const toast = el('div', 'toast ' + type, message);
    toast.dir = 'auto';
    (document.querySelector('dialog[open]') || document.querySelector('#toasts')).append(toast);
    setTimeout(() => toast.remove(), 4200);
}

export function handleApiError(error) {
    if (error.status === 401 && !isAuthenticated()) return logout();
    showToast(error.message, 'error');
}

export function logout() {
    removeToken();
    location.replace('login.html');
}

export function requireAuth() {
    if (isAuthenticated()) return true;
    logout();
    return false;
}

export function getTheme() {
    return document.documentElement.dataset.theme;
}

export function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('khanPost_theme', theme);
    document.querySelector('.theme')?.replaceChildren(icon(theme === 'dark' ? 'sun' : 'moon'));
}

export function toggleTheme() {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

export function timeAgo(value) {
    const seconds = (Date.now() - new Date(value).getTime()) / 1000;
    if (!Number.isFinite(seconds)) return '';
    for (const [n, suffix] of [
        [31536000, 'y'],
        [2592000, 'mo'],
        [86400, 'd'],
        [3600, 'h'],
        [60, 'm'],
    ]) {
        if (seconds >= n) return Math.floor(seconds / n) + suffix;
    }
    return 'now';
}

export function formatDate(date) {
    return new Date(date).toLocaleDateString('en', { month: 'long', year: 'numeric' });
}

export function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join('')
        .toUpperCase();
}

export function createAvatar(user, size = '') {
    const tag = el('span', 'avatar ' + size);
    const name = user.fullName || user.username || 'User';
    const initials = getInitials(name);
    tag.textContent = initials;
    tag.dataset.color = name.codePointAt(0) % 5;
    const url = getImageUrl(user.profileImage);
    if (url) {
        const image = el('img');
        image.alt = '';
        image.onerror = () => (tag.textContent = initials);
        image.src = url;
        tag.replaceChildren(image);
    }
    return tag;
}

export const same = (a, b) => String(a) === String(b);
export const formatNumber = (value) =>
    new Intl.NumberFormat('en', { notation: 'compact' }).format(value);
export function identity(user, meta, size) {
    const link = el('a', 'identity');
    link.href = 'profile.html?username=' + encodeURIComponent(user.username);
    const names = el('span', 'names');
    const name = el('strong', '', user.fullName || user.username);
    name.dir = 'auto';
    names.append(name, el('small', '', '@' + user.username + (meta ? ' · ' + meta : '')));
    link.append(createAvatar(user, size), names);
    return link;
}

export function debounce(fn, wait = 320) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), wait);
    };
}

export function modal(title, body) {
    const dialog = document.querySelector('#modal');
    const header = el('div', 'row');
    const h = el('h2', '', title);
    h.id = 'dialogTitle';
    header.append(
        h,
        iconButton('Close', 'close', () => dialog.close()),
    );
    dialog.replaceChildren(header, body);
    dialog.showModal();
    return dialog;
}

export function textEditor(title, initial, max, action, submit = 'Save') {
    const form = el('form', 'stack');
    const field = el('textarea');
    field.setAttribute('aria-label', title);
    field.dir = 'auto';
    field.maxLength = max;
    field.rows = 5;
    field.value = initial;
    const footer = el('div', 'row');
    const count = el('small');
    const save = el('button', 'primary', submit);
    field.oninput = () => {
        count.textContent = field.value.length + ' / ' + max;
        save.disabled = !field.value.trim();
    };
    field.oninput();
    footer.append(count, save);
    form.append(field, footer);
    const dialog = modal(title, form);
    field.focus();
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (save.disabled) return;
        save.disabled = field.disabled = true;
        try {
            await action(field.value.trim());
            if (form.isConnected) dialog.close();
        } catch (error) {
            handleApiError(error);
        } finally {
            field.disabled = false;
            field.oninput();
        }
    };
}

export function confirmAction(title, action) {
    const content = el('div', 'stack');
    const choices = el('div', 'end');
    const cancel = button('Cancel', 'outline', () => dialog.close());
    const remove = button('Delete', 'danger', async () => {
        remove.disabled = true;
        try {
            await action();
            if (content.isConnected) dialog.close();
        } catch (error) {
            handleApiError(error);
        } finally {
            remove.disabled = false;
        }
    });
    choices.append(cancel, remove);
    content.append(el('p', '', 'This action cannot be undone.'), choices);
    const dialog = modal(title, content);
}

export function pager(parent, fetchRows, render, empty, size = 10, infinite = false) {
    const items = el('div', 'items');
    const more = button('Load more', 'quiet more', load);
    parent.replaceChildren(items, more);
    let page = 1;
    const seen = new Set();
    const observer = infinite
        ? new IntersectionObserver(
              (entries) => {
                  if (!more.isConnected) observer.disconnect();
                  else if (entries[0].isIntersecting) load();
              },
              { rootMargin: '160px' },
          )
        : null;

    async function load() {
        if (more.disabled || more.hidden) return;
        more.disabled = true;
        more.textContent = 'Loading…';
        more.classList.add('loading');
        try {
            const rows = await fetchRows(page, size);
            for (const row of rows) {
                if (seen.has(String(row.id))) continue;
                items.append(render(row));
                seen.add(String(row.id));
            }
            if (!seen.size) items.append(el('p', 'empty', empty));
            more.hidden = rows.length < size;
            if (more.hidden) observer?.disconnect();
            else if (more.isConnected) observer?.observe(more);
            page++;
            more.textContent = 'Load more';
        } catch (error) {
            observer?.disconnect();
            more.textContent = 'Try again';
            handleApiError(error);
        } finally {
            more.disabled = false;
            more.classList.remove('loading');
        }
    }
    load();
    return () => observer?.disconnect();
}

document.querySelectorAll('[data-icon]').forEach((node) => node.append(icon(node.dataset.icon)));
const theme = document.querySelector('.theme');
theme.replaceChildren(icon(getTheme() === 'dark' ? 'sun' : 'moon'));
theme.onclick = toggleTheme;
