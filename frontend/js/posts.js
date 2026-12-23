import { api } from './api.js';
import {
    el,
    button,
    icon,
    identity,
    createAvatar,
    textEditor,
    confirmAction,
    same,
    timeAgo,
    formatNumber,
    showToast,
    pager,
    handleApiError,
} from './utils.js';
import { likeButton } from './likes.js';
import { commentSection } from './comments.js';

export function composer(me, refresh) {
    const form = el('form', 'composer card');
    const key = 'khanPost_draft_' + me.id;
    const field = el('textarea');
    field.placeholder = 'What’s on your mind?';
    field.setAttribute('aria-label', 'New post');
    field.dir = 'auto';
    field.maxLength = 2000;
    field.rows = 2;
    field.value = localStorage.getItem(key) || '';
    const top = el('div', 'topline');
    top.append(createAvatar(me), field);
    const footer = el('div', 'row');
    const count = el('small');
    const send = button('Post', 'primary', null, 'send');
    send.type = 'submit';
    footer.append(count, send);
    form.append(top, footer);

    field.oninput = () => {
        field.style.height = 'auto';
        field.style.height = Math.min(320, field.scrollHeight + 2) + 'px';
        if (field.value) localStorage.setItem(key, field.value);
        else localStorage.removeItem(key);
        send.disabled = !field.value.trim();
        count.textContent =
            (field.value ? 'Draft saved  ·  ' : '') + field.value.length + ' / 2000';
    };
    field.oninput();
    requestAnimationFrame(field.oninput);
    field.onkeydown = (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') form.requestSubmit();
    };
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (send.disabled) return;
        send.disabled = field.disabled = true;
        try {
            await api.post('/posts', { content: field.value.trim() });
            field.value = '';
            showToast('Post published.');
            refresh();
        } catch (err) {
            handleApiError(err);
        } finally {
            field.disabled = false;
            field.oninput();
        }
    };
    return form;
}

function postCard(post, me, refresh) {
    const card = el('article', 'card post');
    const head = el('div', 'row');
    head.append(identity(post, timeAgo(post.createdAt)));
    const text = el('p', 'user-text');
    text.dir = 'auto';
    const expand = button('Read more', 'link', () => {
        text.classList.toggle('clamp');
        expand.textContent = text.classList.contains('clamp') ? 'Read more' : 'Show less';
    });
    function setText(content) {
        text.textContent = content;
        expand.hidden = content.length <= 360 && content.split('\n').length <= 6;
        text.classList.toggle('clamp', !expand.hidden);
        expand.textContent = 'Read more';
        if (!expand.hidden)
            requestAnimationFrame(() => {
                if (text.scrollHeight <= text.clientHeight) expand.hidden = true;
            });
    }
    setText(post.content);
    if (same(post.userId, me.id)) {
        const menu = el('details', 'post-menu');
        const summary = el('summary', 'icon-btn');
        summary.setAttribute('aria-label', 'Post options');
        summary.append(icon('more'));
        const options = el('div', 'card menu');
        options.append(
            button(
                'Edit',
                'quiet',
                () => {
                    menu.open = false;
                    textEditor('Edit post', text.textContent, 2000, async (content) => {
                        await api.patch('/posts/' + post.id, { content });
                        setText(content);
                        showToast('Post updated.');
                    });
                },
                'pen',
            ),
            button(
                'Delete',
                'quiet red',
                () => {
                    menu.open = false;
                    confirmAction('Delete post?', async () => {
                        await api.delete('/posts/' + post.id);
                        showToast('Post deleted.');
                        refresh();
                    });
                },
                'trash',
            ),
        );
        menu.append(summary, options);
        head.append(menu);
    }
    const footer = el('div', 'reactions');
    const count = el('span', '', formatNumber(post.commentCount));
    let section;
    const comments = button(
        '',
        'reaction',
        () => {
            if (!section) {
                section = commentSection(post, me, (delta) => {
                    post.commentCount = Math.max(0, post.commentCount + delta);
                    count.textContent = formatNumber(post.commentCount);
                });
                card.append(section);
            } else section.hidden = !section.hidden;
            comments.setAttribute('aria-expanded', String(!section.hidden));
        },
        'comment',
    );
    comments.setAttribute('aria-label', 'Comments');
    comments.setAttribute('aria-expanded', 'false');
    comments.append(count);
    footer.append(likeButton(post), comments);
    card.append(head, text, expand, footer);
    return card;
}

export function timeline(parent, me, endpoint, empty) {
    let stop;
    function refresh() {
        stop?.();
        stop = pager(
            parent,
            async (page, size) => {
                const data = await api.get(endpoint + '?page=' + page + '&limit=' + size);
                return data.posts;
            },
            (post) => postCard(post, me, refresh),
            empty,
            10,
            true,
        );
    }
    refresh();
    return refresh;
}

document.addEventListener('click', (e) => {
    for (const menu of document.querySelectorAll('.post-menu[open]')) {
        if (!menu.contains(e.target)) menu.open = false;
    }
});
