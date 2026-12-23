import { api } from './api.js';
import { button, formatNumber, handleApiError, el } from './utils.js';

export function likeButton(post) {
    const path = '/posts/' + post.id + '/likes';
    const count = el('span');
    const node = button(
        '',
        'reaction',
        async () => {
            node.disabled = true;
            try {
                if (post.isLiked) await api.delete(path);
                else await api.post(path);
                post.likeCount = Math.max(0, post.likeCount + (post.isLiked ? -1 : 1));
                post.isLiked = !post.isLiked;
                render();
            } catch (err) {
                if ([404, 409].includes(err.status)) {
                    try {
                        const value = await api.get(path);
                        post.isLiked = value.liked;
                        post.likeCount = Number(value.likeCount);
                        render();
                    } catch (error) {
                        handleApiError(error);
                    }
                } else handleApiError(err);
            } finally {
                node.disabled = false;
            }
        },
        'heart',
    );
    node.append(count);
    function render() {
        count.textContent = formatNumber(post.likeCount);
        node.setAttribute(
            'aria-label',
            (post.isLiked ? 'Unlike' : 'Like') + ' · ' + post.likeCount,
        );
        node.setAttribute('aria-pressed', String(post.isLiked));
    }
    render();
    return node;
}
