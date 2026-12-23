import { api, saveToken } from './api.js';
import { icon, showToast } from './utils.js';

const form = document.querySelector('form');
const register = form.id === 'registerForm';
const submit = form.querySelector('[type=submit]');
const message = form.querySelector('[role=alert]');
const original = submit.textContent;

for (const button of document.querySelectorAll('.reveal')) {
    const input = document.getElementById(button.dataset.target);
    button.append(icon('eye'));
    button.onclick = () => {
        const reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        button.replaceChildren(icon(reveal ? 'hide' : 'eye'));
        button.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
    };
}

if (location.search === '?registered') showToast('Account created. Sign in to continue.');
form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    message.hidden = true;
    const data = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    submit.textContent = 'Please wait…';
    try {
        if (new TextEncoder().encode(data.password).length > 72) {
            throw new Error('Your password must fit within 72 UTF-8 bytes.');
        }
        if (register) {
            if (['me', 'search'].includes(data.username.trim().toLowerCase()))
                throw new Error('That username is reserved.');
            if (data.password !== data.confirmPassword) throw new Error('Passwords do not match.');
            delete data.confirmPassword;
            await api.post('/auth/register', data, false);
            location.replace('login.html?registered');
        } else {
            const result = await api.post('/auth/login', data, false);
            saveToken(result.token);
            location.replace('index.html');
        }
    } catch (error) {
        message.textContent = error.message;
        message.hidden = false;
        submit.textContent = original;
        submit.disabled = false;
    }
};
submit.disabled = false;
