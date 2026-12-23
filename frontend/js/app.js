import { api } from './api.js';
import {
    el,
    button,
    identity,
    createAvatar,
    requireAuth,
    logout,
    handleApiError,
    debounce,
    modal,
    pager,
    same,
} from './utils.js';
import { composer, timeline } from './posts.js';
import { person } from './follows.js';
import { profile } from './profile.js';

const main = document.querySelector('#main');
const view =
    document.body.dataset.page === 'profile'
        ? 'profile'
        : location.hash === '#explore'
          ? 'explore'
          : 'home';
const prompts = [
    'What did you learn from a stranger?',
    'Describe a place that feels like home.',
    'Which small habit changed your day?',
    'What would you tell your younger self?',
    'What made you smile this week?',
    'What are you learning right now?',
    'Which words have stayed with you?',
];
const question = prompts[new Date().getDay()];

function search(me) {
    const form = document.querySelector('#search');
    const input = form.querySelector('input');
    const results = document.querySelector('#results');
    function hide() {
        results.hidden = true;
    }
    function run() {
        const q = input.value.trim();
        if (!q || document.activeElement !== input) return hide();
        hide();
        results.hidden = false;
        pager(
            results,
            async (page, size) => {
                const query = new URLSearchParams({ q, page, limit: size });
                return (await api.get('/users/search?' + query)).users;
            },
            (u) => person(u, me),
            'No people found.',
            6,
        );
    }
    const later = debounce(run);
    input.oninput = () => {
        hide();
        later();
    };
    input.onfocus = run;
    form.onsubmit = (event) => {
        event.preventDefault();
        run();
    };
    input.onkeydown = (e) => {
        if (e.key === 'Escape') hide();
    };
    document.addEventListener('click', (event) => {
        if (!form.contains(event.target)) hide();
    });
}

async function suggestions(me) {
    const panel = document.getElementById('suggestions');
    try {
        const data = await api.get('/posts?limit=30');
        const unique = new Map();
        for (const p of data.posts) {
            if (!same(p.userId, me.id)) unique.set(p.userId, { ...p, id: p.userId });
        }
        const authors = Array.from(unique.values()).slice(0, 6);
        const users = await Promise.all(
            authors.map(async (author) => {
                const state = await api.get('/users/' + author.id + '/follow-status');
                return { ...author, isFollowing: state.isFollowing };
            }),
        );
        panel.replaceChildren(
            ...users
                .sort((a, b) => Number(a.isFollowing) - Number(b.isFollowing))
                .slice(0, 4)
                .map((u) => person(u, me)),
        );
        if (!users.length) panel.append(el('p', 'empty', 'Find someone by name or username.'));
    } catch (err) {
        panel.replaceChildren(button('Retry', 'quiet', () => suggestions(me)));
        handleApiError(err);
    }
}

async function start() {
    if (!requireAuth()) return;
    const { user: me } = await api.get('/users/me');
    const mine = document.querySelector('#myAvatar');
    mine.append(createAvatar(me, 'sm'));
    document.querySelector('#account').append(identity(me));
    document.querySelector('#logout').onclick = logout;
    document.querySelector('[data-view="' + view + '"]').setAttribute('aria-current', 'page');
    search(me);
    document.querySelector('#question').textContent = question;
    suggestions(me);
    function people() {
        const body = el('div');
        modal('Discover people', body);
        const list = document.querySelector('#suggestions');
        const searchLink = button(
            'Search by name',
            'outline wide',
            () => {
                document.querySelector('#modal').close();
                document.querySelector('#search input').focus();
            },
            'search',
        );
        body.append(searchLink);
        for (const a of list.querySelectorAll('a.identity')) body.append(a.cloneNode(true));
        if (!list.querySelector('a.identity'))
            body.append(el('p', 'empty', 'Search for a name or browse Explore.'));
    }
    document.querySelector('#people').onclick = people;
    document.querySelector('#discover').onclick = () =>
        document.querySelector('#search input').focus();
    function write(prompt = '') {
        if (view === 'profile') {
            location.assign('index.html?write=' + (prompt ? 'prompt' : 'new'));
            return;
        }
        const field = document.querySelector('.composer textarea');
        if (prompt && !field.value.trim()) {
            field.value = prompt + '\n\n';
            field.oninput();
        }
        field.scrollIntoView({ block: 'center' });
        field.focus();
    }
    document.querySelector('#write').onclick = () => write();
    document.querySelector('#inspire').onclick = () => write(question);
    if (view === 'profile') return profile(main, me);

    const head = el('div', 'row page-title');
    const list = el('div');
    const explore = view === 'explore';

    const tabs = el('div', 'tabs');
    for (const [key, label, url] of [
        ['home', 'Following', 'index.html'],
        ['explore', 'Everyone', 'index.html#explore'],
    ]) {
        const tab = el('a', key === view ? 'selected' : '', label);
        tab.href = url;
        tabs.append(tab);
    }
    head.append(el('h1', '', explore ? 'Explore' : 'Home'), tabs);
    const compose = composer(me, () => refresh());
    main.replaceChildren(head, compose, list);
    const refresh = timeline(
        list,
        me,
        explore ? '/posts' : '/posts/feed',
        explore
            ? 'No posts yet. Start the conversation.'
            : 'Your feed is quiet. Write a post or find people in Explore.',
    );
    window.addEventListener('follow-change', () => {
        if (!explore) refresh();
    });
    const mode = new URLSearchParams(location.search).get('write');
    if (mode) {
        write(mode === 'prompt' ? question : '');
        history.replaceState(null, '', 'index.html');
    }
}
window.addEventListener('hashchange', () => location.reload());
window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
});
start().catch((err) => {
    handleApiError(err);
    const panel = el('section', 'card stack');
    panel.append(
        el('h2', '', 'Unable to load this page'),
        el('p', '', err.message),
        button('Try again', 'primary', () => location.reload()),
        button('Sign out', 'outline', logout),
    );
    main.replaceChildren(panel);
});
