import { ROOM } from './room.js';

const APP_ORIGIN = new URL(ROOM.app).origin;
const frame = () => document.querySelector('iframe.chat-frame');
let src = '';
let shown = '';
let features = [];

function theme() {
    const set = document.documentElement.getAttribute('data-theme');
    if (set === 'ink' || set === 'dark') return 'ink';
    if (set === 'paper') return 'light';
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'ink' : 'light';
}

function post(type, data) {
    const el = frame();
    if (el && el.contentWindow) el.contentWindow.postMessage({ type, data }, APP_ORIGIN);
}

function address(channelId) {
    const params = { embed: '1', theme: theme() };
    if (channelId) Object.assign(params, { server: ROOM.serverId, channel: channelId });
    else params.room = ROOM.serverId;
    return ROOM.app + '?' + new URLSearchParams(params).toString();
}

export function chatFrameSrc(channelId) {
    const mounted = !!frame();
    if (mounted && channelId === shown) return src;
    if (mounted && !channelId) return src;
    shown = channelId;
    if (mounted && features.includes('open-channel')) {
        post('openChannel', { channelId });
        return src;
    }
    features = [];
    src = address(channelId);
    return src;
}

window.addEventListener('message', (e) => {
    if (e.origin !== APP_ORIGIN || !frame() || e.source !== frame().contentWindow) return;
    if (!e.data || e.data.type !== 'ready') return;
    features = (e.data.data && e.data.data.features) || [];
    if (features.includes('theme')) post('setTheme', { theme: theme() });
});

const retheme = () => { if (features.includes('theme')) post('setTheme', { theme: theme() }); };
new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
