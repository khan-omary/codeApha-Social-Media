import { api } from './api.js';
import {
    el,
    button,
    iconButton,
    identity,
    timeAgo,
    pager,
    same,
    textEditor,
    confirmAction,
    handleApiError,
} from './utils.js';

export function commentSection(post, me, updateCount) {
    const url = '/posts/' + post.id + '/comments';
    const wrap = el('section', 'comments');
    const form = el('form', 'row');
    const input = el('textarea');
    input.placeholder = 'Write a comment…';
    input.setAttribute('aria-label', 'Comment');
    input.dir = 'auto';
    input.rows = 1;
    input.maxLength = 1000;
    input.required = true;
    const send = button('Reply', 'primary');
    send.type = 'submit';
    const list = el('div');
    form.append(input, send);
    wrap.append(form, list);
    function render(c) {
        const row = el('div', 'comment');
        const head = el('div', 'row');
        head.append(identity(c, timeAgo(c.createdAt), 'sm'));
        const text = el('p', 'user-text', c.content);
        text.dir = 'auto';
        if (same(c.userId, me.id)) {
            const tools = el('div', 'end');
            tools.append(
                iconButton('Edit comment', 'pen', () =>
                    textEditor('Edit comment', text.textContent, 1000, async (content) => {
                        await api.patch('/comments/' + c.id, { content });
                        text.textContent = content;
                    }),
                ),
                iconButton('Delete comment', 'trash', () =>
                    confirmAction('Delete comment?', async () => {
                        await api.delete('/comments/' + c.id);
                        updateCount(-1);
                        load();
                    }),
                ),
            );
            head.append(tools);
        }
        row.append(head, text);
        return row;
    }
    function load() {
        pager(
            list,
            async (page, size) =>
                (await api.get(url + '?page=' + page + '&limit=' + size)).comments,
            render,
            'Be the first to comment.',
            5,
        );
    }
    form.onsubmit = async (e) => {
        e.preventDefault();
        const content = input.value.trim();
        if (!content || send.disabled) return;
        send.disabled = input.disabled = true;
        try {
            await api.post(url, { content });
            input.value = '';
            updateCount(1);
            load();
        } catch (err) {
            handleApiError(err);
        } finally {
            input.disabled = send.disabled = false;
        }
    };
    load();
    return wrap;
}
