export const SERVER_URL = window.location.origin;
const TOKEN_KEY = 'khanPost_token';

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const removeToken = () => sessionStorage.removeItem(TOKEN_KEY);
export const isAuthenticated = () => Boolean(getToken());

export function saveToken(token) {
    if (typeof token !== 'string' || !token.trim()) throw new Error('Missing login token.');
    sessionStorage.setItem(TOKEN_KEY, token);
}

export class ApiError extends Error {
    constructor(message, status, data = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
    }
}

async function request(method, endpoint, body, auth) {
    const token = getToken();
    const headers = { Accept: 'application/json' };
    if (auth && !token) throw new ApiError('Please sign in.', 401);
    if (auth) headers.Authorization = 'Bearer ' + token;
    if (body != null && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
        const res = await fetch(SERVER_URL + '/api' + endpoint, {
            method,
            headers,
            body,
            signal: controller.signal,
            redirect: 'error',
            credentials: 'omit',
        });
        const text = await res.text();
        let data = null;
        if (text) {
            try {
                data = JSON.parse(text);
            } catch {
                throw new ApiError(
                    'Unexpected response from the API (' + res.status + ').',
                    res.status,
                );
            }
        }
        if (!res.ok) {
            if (auth && res.status === 401 && token === getToken()) removeToken();
            throw new ApiError(data?.message || 'Request failed.', res.status, data);
        }
        return data;
    } catch (err) {
        if (err instanceof ApiError) throw err;
        if (err.name === 'AbortError')
            throw new ApiError('Request timed out. Refresh to check the result.', 408);
        throw new ApiError('Cannot reach khanPost. Check the server and CLIENT_URL.', 0);
    } finally {
        clearTimeout(timer);
    }
}

export const api = {
    get: (path, auth = true) => request('GET', path, null, auth),
    post: (path, body = null, auth = true) => request('POST', path, body, auth),
    patch: (path, body, auth = true) => request('PATCH', path, body, auth),
    delete: (path, auth = true) => request('DELETE', path, null, auth),
};

export function getImageUrl(path) {
    return /^\/uploads\/profiles\/[a-f0-9-]+\.webp$/i.test(path) ? SERVER_URL + path : null;
}
