import { Router } from 'https://cdn.jsdelivr.net/gh/AnEntrypoint/design@f53a1125b894623994ca8001caca6855922013b8/dist/247420.js';
import { pages } from './lib/components.js';
import { loadShowcase } from './lib/projects.js';
import { loadBlogPosts } from './lib/community.js';
import VideoPlayer from './lib/video.js';
import Music from './lib/music.js';
import { renderGuide } from './lib/guide-grid.js';
import { installTvUi } from './lib/tv-ui.js';
import { syncHomeScreen } from './lib/home-screen.js';
import { loadRoom, onRoomChange, roomState } from './lib/room.js';

const router = new Router({ fallback: pages.home });
window.__router = router;

window.__music = new Music();

Object.entries(pages).forEach(([name, component]) => router.register(name, component));

loadShowcase().then(() => router.render && router.render());
loadBlogPosts().then(() => router.render && router.render());
window.__debug.showcase = () => loadShowcase();
window.__debug.blogPosts = () => loadBlogPosts();
window.__debug.room = () => roomState();
onRoomChange(() => router.render());
const tuneHomeScreen = () => syncHomeScreen(player);
setInterval(tuneHomeScreen, 5000);
document.addEventListener('visibilitychange', tuneHomeScreen);
const ROOM_ROUTES = /^#\/(home|community|lore|chat)?(\/|$)/;
function roomRouteActive() { return !location.hash || location.hash === '#/' || ROOM_ROUTES.test(location.hash); }
setInterval(() => { if (roomRouteActive() && document.visibilityState === 'visible') loadRoom(); }, 60000);

const player = new VideoPlayer();
window.__debug.videoPlayer = player;
window.__debug.video = player.state;
window.__debug.scheduler = player.scheduler.state;
installTvUi(player);
function renderSchedule() {
    const el = document.getElementById('schedule');
    if (!el) return;
    const sched = player.scheduler.schedule;
    if (!sched || !sched.length) {
        el.innerHTML = '<p class="ds-prose">No schedule data.</p>';
        return;
    }
    renderGuide(el, sched, player.loadedWeek);
}
function renderNowNext() {
    const nowEl = document.getElementById('tv-now');
    const nextEl = document.getElementById('tv-next');
    if (!nowEl && !nextEl) return;
    const sched = player.scheduler.schedule;
    if (!sched || !sched.length) {
        if (nowEl) nowEl.textContent = 'off air — no schedule loaded';
        if (nextEl) nextEl.textContent = '—';
        return;
    }
    const slot = player.scheduler.getCurrentSlot();
    if (nowEl) {
        nowEl.textContent = slot
            ? (slot.entry.title || slot.entry.v || 'untitled')
            : 'tuning in — the clock is still syncing';
    }
    const upcoming = player.scheduler.getUpcomingSlots(1);
    if (nextEl) {
        if (upcoming.length) {
            const u = upcoming[0];
            const secs = player.scheduler.secondsSinceWeekStart(new Date());
            const mins = Math.max(0, Math.round((u.time - secs) / 60));
            const when = mins <= 0 ? 'any second' : (mins >= 1440 ? 'in ' + Math.round(mins / 1440) + ' day' + (Math.round(mins / 1440) === 1 ? '' : 's') : mins === 1 ? 'in 1 min' : 'in ' + mins + ' min');
            nextEl.textContent = `${u.entry.title || u.entry.v} — ${when}`;
        } else {
            nextEl.textContent = 'wraps to next week';
        }
    }
}

function renderTv() {
    renderSchedule();
    renderNowNext();
}

window.__tvGuideToggle = () => {
    const overlay = document.getElementById('tv-guide-overlay');
    if (!overlay) return;
    const hidden = overlay.classList.contains('hidden');
    overlay.classList.toggle('hidden', !hidden);
    if (hidden) renderSchedule();
};
window.__tvFullscreenToggle = async () => {
    const stage = document.querySelector('.tv-stage');
    if (!stage) throw new Error('TV fullscreen requested without a .tv-stage element');
    if (document.fullscreenElement === stage) {
        await document.exitFullscreen();
        return;
    }
    if (document.fullscreenElement) throw new Error('another element is already fullscreen: ' + document.fullscreenElement.className);
    await stage.requestFullscreen();
};
function syncTvFullscreenLabel() {
    const button = document.getElementById('tv-fullscreen');
    if (button) button.textContent = document.fullscreenElement ? 'exit fullscreen' : 'fullscreen';
}
document.addEventListener('fullscreenchange', syncTvFullscreenLabel);
let tvTick = null;
function startTvTick() {
    if (tvTick) return;
    tvTick = setInterval(() => {
        if (!document.getElementById('tv-now')) { clearInterval(tvTick); tvTick = null; return; }
        player.syncSlot().then(renderNowNext).catch(e => console.error('TV slot sync error:', e));
    }, 15000);
}

function handleRouteChange() {
    const tvPlayerEl = document.getElementById('tv-player');
    window.__music.setTvActive(!!tvPlayerEl);
    if (!tvPlayerEl) document.body.classList.remove('tv-theatre');
    if (tvPlayerEl && !tvPlayerEl.contains(player.videoElement)) {
        player.container = null;
        player.init('tv-player').then(() => renderTv()).catch(e => console.error('TV init error:', e));
    } else if (!tvPlayerEl && !player.scheduler.schedule.length) {
        player.loadSchedule().catch(e => console.error('Schedule load error:', e));
    }
    player.scheduler.getUpcomingSlots();
    if (tvPlayerEl) { startTvTick(); }
    if (player.scheduler.schedule.length) { renderTv(); tuneHomeScreen(); }
    else player.loadSchedule().then(() => { renderTv(); tuneHomeScreen(); }).catch(() => {});
}

function syncFromHash() {
    if (roomRouteActive()) loadRoom();
    router.render();
    handleRouteChange();
}

async function waitForSdk(timeoutMs = 5000) {
    const start = Date.now();
    while (!window.ds || !window.ds.applyDiff) {
        if (Date.now() - start > timeoutMs) throw new Error('SDK failed to load');
        await new Promise(r => setTimeout(r, 16));
    }
}

async function init() {
    await waitForSdk();
    if (roomRouteActive()) loadRoom();
    router.start();
    handleRouteChange();
    window.addEventListener('hashchange', () => setTimeout(syncFromHash, 0));
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
