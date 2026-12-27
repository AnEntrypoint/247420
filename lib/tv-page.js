import { JoinLink } from './community.js';

const C = () => (window.ds && window.ds.components) || {};
const h = (...a) => window.ds.h(...a);

export function TvPage() {
    const Panel = C().Panel;

    const stage = h('div', { class: 'tv-stage' },
        h('div', { id: 'tv-player' }),
        h('div', { id: 'tv-guide-overlay', class: 'tv-guide-overlay hidden' },
            h('div', { class: 'panel-head' },
                h('span', {}, 'full schedule — this week'),
                h('button', {
                    class: 'btn',
                    onclick: () => { document.getElementById('tv-guide-overlay').classList.add('hidden'); }
                }, 'close')
            ),
            h('div', { id: 'schedule', class: 'panel-body' })
        )
    );
    const nowNext = h('div', { class: 'tv-nownext panel' },
        h('div', { class: 'tv-nownext-now' },
            h('span', { class: 'tv-nownext-label g-green' }, 'on air now'),
            h('span', { id: 'tv-now', class: 'tv-nownext-title' }, 'syncing to the broadcast clock...')
        ),
        h('div', { class: 'tv-nownext-next' },
            h('span', { class: 'tv-nownext-label' }, 'up next'),
            h('span', { id: 'tv-next', class: 'tv-nownext-title' }, '—'),
            h('span', { id: 'tv-countdown', class: 'tv-countdown', 'aria-live': 'off' }, '')
        ),
        h('button', { class: 'btn tv-theatre-exit', onclick: () => window.__tvTheatreToggle() }, 'exit theatre')
    );

    const controls = h('div', { class: 'panel' },
        h('div', { class: 'panel-head' },
            h('span', {}, h('span', { id: 'tv-status' }, 'loading broadcast...')),
            h('span', { class: 'tv-controls-right' },
                h('span', { class: 'tv-audio', role: 'group', 'aria-label': 'sound' },
                    h('span', { class: 'tv-vol-label' }, 'sound'),
                    h('button', { id: 'tv-mute', class: 'btn', 'aria-pressed': 'false', onclick: () => window.__tvMuteToggle() }, 'mute'),
                    h('input', {
                        id: 'tv-volume', type: 'range', min: '0', max: '1', step: '0.05', value: '0.8',
                        class: 'tv-volume-input', 'aria-label': 'volume',
                        oninput: (e) => {
                            const p = window.__debug?.videoPlayer;
                            if (p) { p.setVolume(parseFloat(e.target.value)); if (p.videoElement) p.videoElement.muted = false; }
                        }
                    }),
                    h('button', { id: 'tv-music', class: 'btn', 'aria-pressed': 'false', onclick: () => window.__tvMusicToggle() }, 'music: off')
                ),
                h('span', { class: 'tv-view', role: 'group', 'aria-label': 'view' },
                    h('button', { id: 'tv-theatre', class: 'btn', 'aria-pressed': 'false', onclick: () => window.__tvTheatreToggle() }, 'theatre'),
                    h('button', { id: 'tv-fullscreen', class: 'btn', onclick: () => window.__tvFullscreenToggle() }, 'fullscreen'),
                    h('button', { class: 'btn', onclick: () => window.__tvGuideToggle() }, 'full guide')
                )
            )
        )
    );
    const keys = h('p', { class: 'tv-keys' }, 'keys — f fullscreen / g guide / t theatre / m mute / up and down volume');
    const tiein = Panel({
        title: 'how the channel works',
        children: [
            h('p', { class: 'ds-prose' },
                'one schedule for everyone: the week, the day and the UTC second decide what is on, so anyone watching sees the same frame. the guide lays each week on a 30-minute grid. series keep a weekly slot, a movie airs at 14:00 and 22:00 UTC, and the rest of every block fills with clip reels from a rights-filtered pool of archive.org and Wikimedia Commons videos. 183 archived weeks rotate underneath.'
            ),
            h('div', { class: 'tv-tiein-actions' },
                h('a', { class: 'btn-primary', href: '/#/chat' }, 'talk about it in the chat'),
                JoinLink({ variant: 'btn', label: 'join the discord' })
            )
        ]
    });

    return window.__shell({
        active: 'tv',
        leaf: 'tv',
        main: [stage, nowNext, controls, keys, tiein]
    });
}
