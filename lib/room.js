export const ROOM = Object.freeze({
    name: '247420',
    serverId: '988af764450d7128e20e8d31004efb717fd10abfd79e57224465863d81468711:discord-367741339393327104',
    guildId: '367741339393327104',
    inviteCode: 'c9VV59MKNr',
    app: 'https://anentrypoint.github.io/zellous/nostr-chat/',
    relays: ['wss://relay.primal.net', 'wss://relay.nostr.net', 'wss://nostr.sathoarder.com', 'wss://x.kojira.io', 'wss://nos.lol']
});

export const DISCORD_INVITE = 'https://discord.com/invite/' + ROOM.inviteCode;
export const zellousRoomUrl = () => ROOM.app + '?room=' + encodeURIComponent(ROOM.serverId);
export const zellousChannelUrl = (channelId) => ROOM.app + '?' + new URLSearchParams({ server: ROOM.serverId, channel: channelId }).toString();
export const discordChannelUrl = (channelId) => 'https://discord.com/channels/' + ROOM.guildId + '/' + String(channelId).replace(/^room-/, '');

const OWNER = ROOM.serverId.split(':')[0];
const KIND_APP = 30078;
const KIND_CHAT = 42;
const BRIDGE_STALE_MS = 150000;
const ACTIVITY_DAYS = 7;
const QUERY_TIMEOUT_MS = 7000;
const REFRESH_MS = 60000;
const d = (ns, ...parts) => ['zellous-' + ns, ...parts].join(':');
const tagOf = (ev, k) => (ev.tags.find(t => t[0] === k) || [])[1];

async function sha256Hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

function queryRelays(filters) {
    const events = new Map();
    const outcome = {};
    const one = (url) => new Promise(resolve => {
        let ws;
        const finish = (why) => { if (outcome[url]) return; outcome[url] = why; clearTimeout(timer); if (ws && ws.readyState <= 1) ws.close(); resolve(); };
        const timer = setTimeout(() => finish('timeout'), QUERY_TIMEOUT_MS);
        try { ws = new WebSocket(url); } catch (e) { finish('refused: ' + e.message); return; }
        ws.onopen = () => ws.send(JSON.stringify(['REQ', 'site', ...filters]));
        ws.onerror = () => finish('error');
        ws.onclose = () => finish('closed');
        ws.onmessage = (m) => {
            const msg = JSON.parse(m.data);
            if (msg[0] === 'EVENT' && msg[2] && msg[2].id) events.set(msg[2].id, msg[2]);
            else if (msg[0] === 'EOSE') finish('eose');
            else if (msg[0] === 'CLOSED') finish('closed: ' + msg[2]);
        };
    });
    return Promise.all(ROOM.relays.map(one)).then(() => {
        const answered = Object.values(outcome).filter(v => v === 'eose').length;
        if (!answered) throw new Error('no relay answered: ' + JSON.stringify(outcome));
        return { events: [...events.values()].sort((a, b) => b.created_at - a.created_at), answered };
    });
}

function parseJson(text, what) {
    try { return JSON.parse(text); } catch (e) { throw new Error(what + ' is not JSON: ' + e.message); }
}

async function loadDiscord() {
    const [invite, widget] = await Promise.all([
        fetch('https://discord.com/api/v10/invites/' + ROOM.inviteCode + '?with_counts=true').then(r => { if (!r.ok) throw new Error('discord invite ' + r.status); return r.json(); }),
        fetch('https://discord.com/api/guilds/' + ROOM.guildId + '/widget.json').then(r => { if (!r.ok) throw new Error('discord widget ' + r.status); return r.json(); })
    ]);
    const voiceChannels = (widget.channels || []).slice().sort((a, b) => a.position - b.position).map(c => ({
        id: c.id,
        name: c.name,
        people: (widget.members || []).filter(m => m.channel_id === c.id).map(m => ({ name: m.username, avatar: m.avatar_url || '', muted: !!(m.self_mute || m.mute) }))
    }));
    return {
        members: invite.approximate_member_count,
        online: invite.approximate_presence_count,
        description: invite.guild && invite.guild.description || '',
        voice: voiceChannels,
        inVoice: voiceChannels.reduce((n, c) => n + c.people.length, 0)
    };
}

async function loadBridge() {
    const first = await queryRelays([
        { kinds: [KIND_APP], '#d': [d('discover', ROOM.serverId), d('channels-bridge', ROOM.serverId)] }
    ]);
    const listingEvent = first.events.find(e => tagOf(e, 'd') === d('discover', ROOM.serverId) && e.pubkey === OWNER);
    const listing = listingEvent ? parseJson(listingEvent.content, 'discover listing') : null;
    const lists = first.events.filter(e => tagOf(e, 'd') === d('channels-bridge', ROOM.serverId));
    const candidates = [...new Set(lists.map(e => e.pubkey))].filter(p => p !== OWNER);

    const channelsFrom = (ev) => ev ? (parseJson(ev.content, 'bridge channel list').channels || []) : [];
    const anyList = lists.find(e => channelsFrom(e).length) || null;
    const draftChannels = channelsFrom(anyList);
    const voiceNames = draftChannels.filter(c => c.type === 'voice').map(c => c.name);
    const roomIds = await Promise.all(voiceNames.map(async n => 'zellous' + (await sha256Hex(ROOM.serverId + ':voice:' + n)).slice(0, 16)));
    const textChannels = draftChannels.filter(c => c.type === 'text' || c.type === 'announcement');
    const hexes = await Promise.all(textChannels.map(c => sha256Hex(ROOM.serverId + ':' + c.id)));
    const since = Math.floor(Date.now() / 1000) - ACTIVITY_DAYS * 86400;
    const filters = [
        { kinds: [KIND_APP], authors: [OWNER], '#d': candidates.map(p => d('member', ROOM.serverId, p)) },
        { kinds: [KIND_APP], authors: [OWNER, ...candidates], '#d': roomIds.map(id => d('voice-guests', id)) }
    ];
    if (hexes.length) filters.push({ kinds: [KIND_CHAT], '#e': hexes, since, limit: 500 });
    const second = candidates.length || hexes.length ? await queryRelays(filters.filter(f => !f['#d'] || f['#d'].length)) : { events: [] };

    const holders = new Set([OWNER]);
    for (const e of second.events) {
        if (e.pubkey !== OWNER || !String(tagOf(e, 'd') || '').startsWith(d('member', ROOM.serverId) + ':')) continue;
        const data = parseJson(e.content, 'member record');
        if (Array.isArray(data.roles) && data.roles.includes('bridge')) holders.add(String(tagOf(e, 'd')).split(':').pop());
    }
    const trustedList = lists.find(e => holders.has(e.pubkey) && channelsFrom(e).length) || null;
    const channels = channelsFrom(trustedList).filter(c => !c.nsfw).sort((a, b) => (a.position || 0) - (b.position || 0));
    const heartbeats = second.events.filter(e => e.kind === KIND_APP && holders.has(e.pubkey) && String(tagOf(e, 'd') || '').startsWith('zellous-voice-guests:'));
    const lastBeat = heartbeats.length ? heartbeats[0].created_at * 1000 : 0;

    const activity = {};
    const hexToId = new Map(hexes.map((hx, i) => [hx, textChannels[i].id]));
    const posters = new Set();
    for (const e of second.events) {
        if (e.kind !== KIND_CHAT) continue;
        const id = hexToId.get(tagOf(e, 'e'));
        if (!id) continue;
        const a = activity[id] || (activity[id] = { count: 0, last: 0 });
        a.count++;
        a.last = Math.max(a.last, e.created_at * 1000);
        posters.add(e.pubkey);
    }
    return {
        listed: !!(listing && listing.status === 'listed'),
        listingName: listing && listing.name || '',
        channels,
        activity,
        weekMessages: Object.values(activity).reduce((n, a) => n + a.count, 0),
        weekPosters: posters.size,
        lastBeat,
        online: !!lastBeat && Date.now() - lastBeat < BRIDGE_STALE_MS,
        relaysAnswered: first.answered
    };
}

const state = { status: 'idle', discord: null, discordError: '', bridge: null, bridgeError: '', loadedAt: 0 };
let inflight = null;
const listeners = new Set();

export function roomState() { return state; }
export function onRoomChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function loadRoom({ force = false } = {}) {
    if (inflight) return inflight;
    if (!force && state.loadedAt && Date.now() - state.loadedAt < REFRESH_MS) return Promise.resolve(state);
    state.status = state.loadedAt ? 'refreshing' : 'loading';
    inflight = Promise.allSettled([loadDiscord(), loadBridge()]).then(([discord, bridge]) => {
        if (discord.status === 'fulfilled') { state.discord = discord.value; state.discordError = ''; }
        else { state.discordError = String(discord.reason && discord.reason.message || discord.reason); console.error('room: discord', discord.reason); }
        if (bridge.status === 'fulfilled') { state.bridge = bridge.value; state.bridgeError = ''; }
        else { state.bridgeError = String(bridge.reason && bridge.reason.message || bridge.reason); console.error('room: bridge', bridge.reason); }
        state.status = 'ready';
        state.loadedAt = Date.now();
        inflight = null;
        listeners.forEach(fn => fn(state));
        return state;
    });
    return inflight;
}

export function ago(ms) {
    if (!ms) return 'never';
    const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
    if (s < 60) return s + 's ago';
    const m = Math.round(s / 60);
    if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60);
    if (h < 48) return h + 'h ago';
    return Math.round(h / 24) + ' days ago';
}
