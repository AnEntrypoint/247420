import { ROOM, DISCORD_INVITE, zellousRoomUrl, zellousChannelUrl, roomState, loadRoom, ago } from './room.js';
import { chatFrameSrc } from './chat-frame.js';

const C = () => (window.ds && window.ds.components) || {};
const h = (...a) => window.ds.h(...a);
const ext = { target: '_blank', rel: 'noopener' };
const fmt = (n) => Number(n).toLocaleString('en-US');

const BRIDGE_FACTS = [
    ['text', 'messages, replies, reactions, attachments, @ mentions, edits and deletes cross in both directions.'],
    ['names', 'discord posts show in zellous under the author\'s server nickname and avatar; zellous posts reach discord through a channel webhook with the zellous name and picture.'],
    ['channels', 'categories, text, announcement, forum, thread, stage and voice channels map to zellous rooms. private and locked threads are never published.'],
    ['voice', 'a bot joins a discord voice channel when people are in it and carries an opus mix both ways with the matching zellous voice room.'],
    ['sound', '/sb plays zellous soundboard clips in discord voice, and a radio stream set by the owner plays into both sides.'],
    ['moderation', 'discord bans and timeouts keep a person out of zellous, zellous bans keep their text out of discord, and discord moderators can delete zellous messages.']
];

const TRUST = [
    ['keys', 'zellous has no accounts. posting takes a key that you make or import, and that key is your identity. browsers keep a framed site\'s storage per top-level site, so a key made on this page stays with 247420.xyz and the zellous site keeps its own. zellous settings has a key backup; use it before you rely on the key.'],
    ['calls', 'voice and video in zellous are peer to peer, so people in the same call can see each other\'s IP address.'],
    ['relays', 'messages are nostr events on public relays and copies on discord. deleting a message asks relays to drop it; a relay or a client that already has it can keep it.'],
    ['code', 'the app, the protocol library and the bridge are open source.']
];

function roomRow({ key, code, title, sub, href, meta, external }) {
    const inner = [
        h('span', { class: 'code' }, code),
        h('span', { class: 'title' }, title, sub ? h('span', { class: 'sub' }, sub) : null),
        h('span', { class: 'meta' }, meta || '')
    ];
    return href
        ? h('a', { key, class: 'row', href, ...(external ? ext : {}) }, ...inner)
        : h('div', { key, class: 'row' }, ...inner);
}

function voiceLine(discord) {
    const busy = discord.voice.filter(c => c.people.length);
    if (!busy.length) return 'nobody in voice';
    return busy.map(c => c.people.map(p => p.name).join(', ') + ' in ' + c.name).join('; ');
}

export function RoomPanel({ compact = false } = {}) {
    const s = roomState();
    const loading = !s.loadedAt;
    const d = s.discord;
    const b = s.bridge;
    const rows = [
        roomRow({
            key: 'discord', code: 'discord', href: DISCORD_INVITE, external: true, meta: 'join',
            title: d ? fmt(d.members) + ' members, ' + fmt(d.online) + ' online' : loading ? 'checking discord' : 'discord did not answer',
            sub: d ? 'join with a discord account. new members accept the server rules before posting.' : s.discordError || ''
        }),
        roomRow({
            key: 'voice', code: 'voice',
            title: d ? (d.inVoice ? d.inVoice + ' in voice' : 'nobody in voice') : loading ? 'checking voice' : 'voice unknown',
            sub: d ? (d.inVoice ? voiceLine(d) : d.voice.length + ' voice channels. the bridge carries voice to zellous and back.') : ''
        }),
        roomRow({
            key: 'bridge', code: 'bridge', href: '/#/chat', meta: 'open',
            title: b ? (b.online ? 'bridge up, chat open in the browser' : 'bridge quiet') : loading ? 'checking the zellous bridge' : 'relays did not answer',
            sub: b
                ? (b.online ? 'heartbeat ' + ago(b.lastBeat) + '. ' : 'last heartbeat ' + ago(b.lastBeat) + '; messages wait on the relays until it is back. ')
                    + fmt(b.weekMessages) + ' bridged messages from ' + fmt(b.weekPosters) + (b.weekPosters === 1 ? ' person' : ' people') + ' this week'
                    + (b.listed ? ', and listed on zellous discover as ' + (b.listingName || ROOM.name) + '.' : '.')
                : s.bridgeError || ''
        })
    ];
    return C().Panel({
        title: 'the server right now',
        right: compact
            ? h('a', { class: 'panel-head-link', href: '/#/community' }, 'about the server')
            : h('button', { type: 'button', class: 'panel-head-link', onclick: () => loadRoom({ force: true }) }, s.status === 'refreshing' || s.status === 'loading' ? 'checking' : 'checked ' + ago(s.loadedAt)),
        children: [
            h('div', { class: 'row-list' }, rows),
            compact ? null : h('div', { class: 'ds-work-actions room-actions' },
                h('a', { class: 'btn-primary', href: '/#/chat' }, 'open the chat here'),
                h('a', { class: 'btn', href: DISCORD_INVITE, ...ext }, 'join on discord'),
                h('a', { class: 'btn', href: zellousRoomUrl(), ...ext }, 'open zellous in a new tab')
            )
        ].filter(Boolean)
    });
}

const TYPE_CODE = { text: '#', announcement: 'news', forum: 'forum', voice: 'voice' };
const TYPE_ORDER = { announcement: 0, text: 1, forum: 2, voice: 3 };

export function ChannelsPanel({ inChat = false } = {}) {
    const b = roomState().bridge;
    if (!b || !b.channels.length) return null;
    const voiceBy = new Map(((roomState().discord || {}).voice || []).map(v => [v.name, v.people.length]));
    const channels = b.channels.slice().sort((x, y) => (TYPE_ORDER[x.type] ?? 9) - (TYPE_ORDER[y.type] ?? 9) || (x.position || 0) - (y.position || 0));
    return C().Panel({
        title: 'channels on the bridge',
        count: channels.length,
        children: [
            h('p', { class: 'ds-prose panel-note' }, inChat
                ? 'pick one to open it in the chat above.'
                : 'each one opens in the chat page. counts are bridged messages this week.'),
            h('div', { class: 'row-list' }, channels.map(c => {
                const a = b.activity[c.id];
                const inVoice = voiceBy.get(c.name) || 0;
                return roomRow({
                    key: c.id,
                    code: TYPE_CODE[c.type] || c.type,
                    title: c.name,
                    sub: c.topic || '',
                    href: '/#/chat/' + encodeURIComponent(c.id),
                    meta: c.type === 'voice' ? (inVoice ? inVoice + ' in voice' : '') : a ? a.count + ' this week' : ''
                });
            }))
        ]
    });
}

function FactsPanel(title, facts) {
    return C().Panel({
        title,
        children: h('div', { class: 'row-list' }, facts.map(([code, text]) => roomRow({ key: code, code, title: text })))
    });
}

function chatStatus() {
    const s = roomState();
    const parts = [];
    if (s.discord) parts.push(fmt(s.discord.online) + ' online on discord');
    if (s.bridge) parts.push(s.bridge.online ? 'bridge up' : 'bridge quiet since ' + ago(s.bridge.lastBeat));
    return parts.length ? parts.join(', ') : s.loadedAt ? 'status unavailable' : 'checking the bridge';
}

export function ChatPage(state) {
    const channelId = state.params && state.params[0] ? decodeURIComponent(state.params[0]) : '';
    const b = roomState().bridge;
    const channel = channelId && b ? b.channels.find(c => c.id === channelId) : null;
    const outside = channelId ? zellousChannelUrl(channelId) : zellousRoomUrl();
    return window.__shell({
        active: 'chat',
        trail: channelId ? ['247420', h('a', { class: 'crumb-link', href: '/#/chat' }, 'chat')] : ['247420'],
        leaf: channel ? '#' + channel.name : channelId ? 'channel' : 'chat',
        main: [
            h('div', { key: 'chat-page', class: 'chat-page' },
                h('div', { class: 'chat-bar' },
                    h('h1', { class: 'chat-title' }, '247420 chat'),
                    h('span', { class: 'chat-status' }, chatStatus()),
                    h('button', { type: 'button', class: 'chat-link', onclick: () => document.getElementById('chat-about').scrollIntoView({ behavior: 'smooth' }) }, 'how it works'),
                    h('a', { class: 'chat-link', href: outside, ...ext }, 'new tab'),
                    h('a', { class: 'chat-link', href: DISCORD_INVITE, ...ext }, 'discord')
                ),
                h('iframe', {
                    key: 'zellous-frame',
                    class: 'chat-frame',
                    src: chatFrameSrc(channelId),
                    title: '247420 chat in zellous',
                    allow: 'microphone; camera; display-capture; autoplay; clipboard-read; clipboard-write; fullscreen',
                    referrerpolicy: 'strict-origin-when-cross-origin'
                })
            ),
            h('div', { key: 'chat-about', id: 'chat-about', class: 'chat-about' },
                C().Lede({ children: 'this is the 247420 discord, carried both ways by zellous. what you post here shows up on discord and the other way round, so you can talk to the server without a discord account.' }),
                FactsPanel('what crosses the bridge', BRIDGE_FACTS),
                FactsPanel('before you post', TRUST),
                C().Panel({
                    title: 'source',
                    children: h('div', { class: 'row-list' }, [
                        roomRow({ key: 'z', code: 'app', title: 'zellous', sub: 'the chat app: a static page on github pages that talks to public nostr relays', href: '/#/p/zellous', meta: 'project' }),
                        roomRow({ key: 'w', code: 'protocol', title: 'wireweave', sub: 'the nostr and webrtc library zellous and the bridge share', href: '/#/p/wireweave', meta: 'project' }),
                        roomRow({ key: 'd', code: 'bridge', title: 'zellous-discord', sub: 'the service that keeps the discord guild and the zellous server in step', href: '/#/p/zellous-discord', meta: 'project' })
                    ])
                })
            )
        ]
    });
}

export { loadRoom };
