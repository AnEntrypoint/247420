const h = (...a) => window.ds.h(...a);

const stillOnly = () => (navigator.connection && navigator.connection.saveData) || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function HomeScreen() {
    return h('figure', { key: 'screen', class: 'screen' },
        h('a', { class: 'screen-glass', href: '/#/tv', 'aria-label': 'watch 247420 tv' },
            h('div', { key: 'home-screen', id: 'home-screen', class: 'screen-picture' }),
            h('span', { class: 'screen-bug' }, 'on air')
        ),
        h('figcaption', { class: 'screen-caption' },
            h('span', { id: 'home-now', class: 'screen-now' }, 'tuning in'),
            h('span', { id: 'home-next', class: 'screen-next' })
        )
    );
}

function picture(host) {
    let video = host.querySelector('video');
    if (video) return video;
    video = document.createElement('video');
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.setAttribute('aria-hidden', 'true');
    video.addEventListener('playing', () => { video.dataset.live = 'yes'; });
    video.addEventListener('emptied', () => { delete video.dataset.live; });
    video.addEventListener('error', () => {
        if (video.getAttribute('src') === '/static.mp4') return;
        video.loop = true;
        video.src = '/static.mp4';
        video.play().catch(() => {});
    });
    host.appendChild(video);
    return video;
}

export function syncHomeScreen(player) {
    const host = document.getElementById('home-screen');
    if (!host || !player.scheduler.schedule.length) return;
    const slot = player.scheduler.getCurrentSlot();
    const entry = slot && slot.entry;
    const title = entry ? entry.title || entry.v : 'off air';
    const next = player.scheduler.getUpcomingSlots(1)[0];
    const now = document.getElementById('home-now');
    const later = document.getElementById('home-next');
    if (now) now.textContent = title;
    if (later) later.textContent = next ? 'next: ' + (next.entry.title || next.entry.v) : '';
    if (stillOnly()) return;
    if (document.readyState !== 'complete') {
        addEventListener('load', () => syncHomeScreen(player), { once: true });
        return;
    }
    const video = picture(host);
    if (document.visibilityState !== 'visible') { video.pause(); return; }
    const url = entry && entry.url && entry.v !== 'static' ? entry.url : '/static.mp4';
    const key = entry ? entry.t + ' ' + url : 'static';
    if (video.dataset.slot !== key) {
        video.dataset.slot = key;
        video.loop = url === '/static.mp4';
        video.src = url;
        if (url !== '/static.mp4') video.currentTime = (entry.kind === 'ad' ? slot.elapsed : slot.seek) || 0;
    }
    if (video.paused) video.play().catch(() => {});
}
