#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
let failures = 0;

function check(name, fn) {
  try {
    fn();
    console.log('  [x] ' + name);
  } catch (e) {
    failures++;
    console.log('  [FAIL] ' + name + ' — ' + e.message);
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

console.log('247420 live verification\n');

console.log('index.html + main.js');
const html = fs.readFileSync(ROOT + '/index.html', 'utf8');
check('index.html has #app root and loads main.js', () => {
  assert(html.includes('id="app"'), 'no #app root');
  assert(html.includes('main.js'), 'main.js not loaded');
});

console.log('\noscraft page + TV fullscreen wiring');
const componentsSource = fs.readFileSync(ROOT + '/lib/components.js', 'utf8');
const tvSource = fs.readFileSync(ROOT + '/lib/tv-page.js', 'utf8');
const mainSource = fs.readFileSync(ROOT + '/main.js', 'utf8');
const stylesSource = fs.readFileSync(ROOT + '/styles.css', 'utf8');
check('oscraft route links directly to the published Pages client (bevy-jayzee wasm, not the retired play.html)', () => {
  assert(/oscraft:\s*OscraftPage/.test(componentsSource), 'oscraft route is not registered');
  const page = componentsSource.slice(componentsSource.indexOf('function OscraftPage'));
  assert(page.includes("const url = 'https://lanmower.github.io/oscraft/'"), 'oscraft page does not use the Pages root URL');
  assert(!componentsSource.includes('/js/client/play.html'), 'oscraft page still links the retired play.html, which 404s');
  assert(!/h\('iframe'/.test(page), 'oscraft page embeds an iframe');
  assert(!stylesSource.includes('.oscraft-frame'), 'unused oscraft iframe CSS is still present');
});
check('TV stage has a native fullscreen control and state sync', () => {
  assert(/tv:\s*TvPage/.test(componentsSource), 'tv route is not registered');
  assert(tvSource.includes("id: 'tv-fullscreen'"), 'TV fullscreen button missing');
  assert(mainSource.includes('window.__tvFullscreenToggle'), 'TV fullscreen handler missing');
  assert(mainSource.includes('requestFullscreen()'), 'TV fullscreen does not call requestFullscreen');
  assert(mainSource.includes('fullscreenchange'), 'TV fullscreen label does not sync on fullscreenchange');
  assert(stylesSource.includes('.tv-stage:fullscreen'), 'fullscreen TV stage CSS missing');
});

console.log('\nzellous chat + discord bridge wiring');
const roomMod = await import(ROOT + '/lib/room.js');
const chatSource = fs.readFileSync(ROOT + '/lib/chat.js', 'utf8');
check('room.js names the discovery-listed bridged server and one invite', () => {
  const { ROOM, DISCORD_INVITE, zellousRoomUrl, zellousChannelUrl, discordChannelUrl } = roomMod;
  assert(/^[0-9a-f]{64}:discord-\d+$/.test(ROOM.serverId), 'serverId is not <owner hex>:discord-<guild id>: ' + ROOM.serverId);
  assert(ROOM.serverId.endsWith(':discord-' + ROOM.guildId), 'serverId and guildId disagree');
  assert(DISCORD_INVITE === 'https://discord.com/invite/' + ROOM.inviteCode, 'DISCORD_INVITE is not built from ROOM.inviteCode');
  const room = new URL(zellousRoomUrl());
  assert(room.origin + room.pathname === ROOM.app && room.searchParams.get('room') === ROOM.serverId, 'room deep link does not round-trip the server id: ' + room.href);
  const ch = new URL(zellousChannelUrl('room-123'));
  assert(ch.searchParams.get('server') === ROOM.serverId && ch.searchParams.get('channel') === 'room-123', 'channel deep link does not round-trip: ' + ch.href);
  assert(discordChannelUrl('room-123') === 'https://discord.com/channels/' + ROOM.guildId + '/123', 'discord channel link strips the room- prefix wrongly');
  assert(ROOM.relays.length >= 3 && ROOM.relays.every(r => r.startsWith('wss://')), 'relay list is not a set of wss:// urls');
});
check('every invite and zellous link on the site comes from room.js', () => {
  const offenders = [];
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.gm', '_site', 'tv', 'saved_videos'].includes(e.name)) continue;
    const f = dir + '/' + e.name;
    if (e.isDirectory()) walk(f);
    else if (/\.(js|mjs|html)$/.test(e.name) && f !== ROOT + '/lib/room.js' && f !== ROOT + '/verify.mjs') {
      const t = fs.readFileSync(f, 'utf8');
      if (/discord\.gg\/|discord\.com\/invite\/|zellous\/nostr-chat/.test(t)) offenders.push(f.slice(ROOT.length + 1));
    }
  } };
  walk(ROOT);
  assert(offenders.length === 0, 'hardcoded invite/zellous url in: ' + offenders.join(', '));
});
check('chat route frames zellous with the permissions voice needs, keyed so re-renders keep the session', () => {
  assert(/chat:\s*ChatPage/.test(componentsSource), 'chat route is not registered');
  assert(/h\('iframe',\s*\{[^}]*key: 'zellous-frame'/.test(chatSource), 'zellous iframe is not keyed; a room refresh would reload it');
  for (const perm of ['microphone', 'autoplay', 'clipboard-write']) assert(chatSource.includes(perm), 'iframe allow list lacks ' + perm);
  assert(/zellousChannelUrl\(/.test(chatSource) && /zellousRoomUrl\(/.test(chatSource), 'chat page does not use the room.js deep links');
});

console.log('\nlegacy one-day schedule.json (kept as data, not loaded by TV)');
const schedule = JSON.parse(fs.readFileSync(ROOT + '/schedule.json', 'utf8'));
check('schedule.json parses to a non-empty array of well-shaped slots', () => {
  assert(Array.isArray(schedule) && schedule.length > 0, 'empty or not an array');
  assert(schedule.every(s => typeof s.t === 'number' && s.v && typeof s.d === 'number'), 'malformed slot');
});

console.log('\nfull TV week rotation (real module + real brotli archive)');
const weekModule = await import('file://' + ROOT.replace(/\\/g, '/') + '/lib/week-schedules.js');
const weeks = weekModule.WEEKS;
const archiveDir = ROOT + '/tv/schedule_weeks/station_1';
const weekManifest = JSON.parse(fs.readFileSync(archiveDir + '/manifest.json', 'utf8'));
const weekArchive = zlib.brotliDecompressSync(fs.readFileSync(archiveDir + '/' + weekManifest.archive));

check('week archive is one indexed brotli concatenation of every original week', () => {
  assert(weekManifest.format === '247420-week-schedules-v2', 'unexpected archive format: ' + weekManifest.format);
  assert(weekArchive.length === weekManifest.rawBytes, 'archive decoded to ' + weekArchive.length + ', expected ' + weekManifest.rawBytes);
  assert(weekManifest.files.length === weekManifest.count, 'manifest count mismatch');
  let offset = 0;
  for (const entry of weekManifest.files) {
    assert(entry.offset === offset, 'non-contiguous archive entry: ' + entry.name);
    assert(weekArchive.subarray(entry.offset, entry.offset + entry.bytes).length === entry.bytes, 'truncated week: ' + entry.name);
    offset += entry.bytes;
  }
  assert(offset === weekArchive.length, 'archive has trailing bytes');
});

check('runtime module carries all 183 weeks and 7,800 playable slots from the archive', () => {
  assert(Array.isArray(weeks) && weeks.length === weekManifest.count, 'module has ' + (weeks && weeks.length) + ' weeks, archive has ' + weekManifest.count);
  let runtimeSlots = 0;
  for (let i = 0; i < weeks.length; i++) {
    const week = weeks[i];
    assert(week.week === i + 1, 'week number out of sequence at index ' + i + ': ' + week.week);
    assert(Date.parse(week.start) === Date.parse('2025-10-11T00:00:00Z'), 'week ' + week.week + ' has unexpected epoch ' + week.start);
    assert(Array.isArray(week.days) && week.days.length === 7, 'week ' + week.week + ' lacks 7 days');
    assert(Array.isArray(week.s) && week.s.length > 0, 'week ' + week.week + ' has no slots');
    runtimeSlots += week.s.length;
    const originalBytes = weekArchive.subarray(weekManifest.files[i].offset, weekManifest.files[i].offset + weekManifest.files[i].bytes);
    const original = JSON.parse(originalBytes.toString('utf8'));
    assert(week.s.length === original.s.length, 'week ' + week.week + ' slot count differs from archive');
    assert(Object.keys(week.v).length === Object.keys(original.v).length, 'week ' + week.week + ' video catalog differs from archive');
    for (const slot of week.s) {
      const [day, clock, videoId, duration] = slot;
      assert(week.days.includes(day), 'week ' + week.week + ' has unknown day ' + day);
      assert(/^\d{1,2}:\d{2} (AM|PM)$/.test(clock), 'week ' + week.week + ' has bad clock ' + clock);
      const video = week.v[videoId];
      assert(Array.isArray(video) && /^https:\/\//.test(video[2]), 'week ' + week.week + ' slot ' + videoId + ' has no playable URL');
      assert(Number(duration) > 0, 'week ' + week.week + ' slot ' + videoId + ' has no duration');
    }
  }
  assert(runtimeSlots === 7800, 'runtime has ' + runtimeSlots + ' slots, expected 7800');
});

check('current UTC time resolves to a playable slot in the full rotation', () => {
  global.window = { __debug: {} };
  return import('file://' + ROOT.replace(/\\/g, '/') + '/lib/video.js').then(async ({ default: VideoPlayer }) => {
    const player = new VideoPlayer();
    const now = new Date();
    const schedule = await player.loadSchedule(now);
    assert(schedule.length > 0, 'selected week has no slots');
    const weekNumber = player.scheduler.getCurrentWeek(now);
    assert(weeks[weekNumber - 1].week === weekNumber, 'scheduler picked an absent week: ' + weekNumber);
    const slot = player.scheduler.getCurrentSlot(now);
    assert(!slot || /^https:\/\//.test(slot.entry.url), 'current slot is not a playable URL');
    const upcoming = player.scheduler.getUpcomingSlots(1, now);
    assert(!upcoming.length || /^https:\/\//.test(upcoming[0].entry.url), 'upcoming slot is not a playable URL');
  });
});

console.log('\nblog-posts.json');
const blogPosts = JSON.parse(fs.readFileSync(ROOT + '/lib/blog-posts.json', 'utf8'));
check('blog posts are well-shaped and sorted newest-first', () => {
  assert(Array.isArray(blogPosts), 'not an array');
  if (!blogPosts.length) return;
  assert(blogPosts.every(p => p.slug && p.title && p.publishedAt), 'missing required field');
  const dates = blogPosts.map(p => Date.parse(p.publishedAt));
  assert(dates.every((d, i) => i === 0 || d <= dates[i - 1]), 'not sorted newest-first');
  assert(blogPosts.every(p => Array.isArray(p.body) && p.body.length > 0), 'empty body');
});

console.log('\nlive project ranking (loads real lib/projects.js + lib/showcase.json)');
const showcase = JSON.parse(fs.readFileSync(ROOT + '/lib/showcase.json', 'utf8'));
global.fetch = async () => ({ ok: true, json: async () => showcase });
const projMod = await import('file://' + ROOT.replace(/\\/g, '/') + '/lib/projects.js');
await projMod.loadShowcase();

const liveWork = projMod.projects.filter(p => projMod.activityFor(p.code).tier === 2);
const ranked = projMod.rankByActivity(liveWork);

check('homepage tier===2 filter excludes anything without real commits in the showcase data', () => {
  for (const p of liveWork) {
    const e = showcase[p.code];
    assert(e && !e.archived && !e.disabled, p.code + ' (' + p.title + ') is archived/disabled but passed the filter');
    assert((e.commits14d || 0) > 0, p.code + ' (' + p.title + ') has commits14d=' + (e.commits14d || 0) + ' but was featured — dormant project leaking through');
  }
});

check('ranking is actually sorted by commits14d descending (not just filtered)', () => {
  for (let i = 1; i < ranked.length; i++) {
    const prev = projMod.activityFor(ranked[i - 1].code).commits14d;
    const cur = projMod.activityFor(ranked[i].code).commits14d;
    assert(prev >= cur, ranked[i - 1].title + ' (' + prev + ') ranked above ' + ranked[i].title + ' (' + cur + ') — out of order');
  }
});

check('projects with zero real 14-day commits are absent from the featured set entirely', () => {
  const dormantWithZeroCommits = projMod.projects.filter(p => {
    const e = showcase[p.code];
    return e && !e.archived && !e.disabled && (e.commits14d || 0) === 0;
  });
  const leaked = dormantWithZeroCommits.filter(p => liveWork.includes(p));
  assert(leaked.length === 0, 'leaked onto homepage: ' + leaked.map(p => p.title).join(', '));
});

console.log('\n  featured (' + ranked.length + '): ' + ranked.slice(0, 8).map(p => p.title).join(', ') + (ranked.length > 8 ? ', …' : ''));

console.log('\ncatalog + showcase consistency');
check('every catalog project has a showcase entry with numeric stars', () => {
  const missing = projMod.projects.filter(p => !(p.code in showcase));
  assert(missing.length === 0, 'no showcase entry: ' + missing.map(p => p.code).join(','));
  assert(Object.values(showcase).every(s => typeof (s.stars ?? 0) === 'number'), 'non-numeric stars field');
});

check('showcase entries carry activity fields needed by activityFor', () => {
  const bad = Object.values(showcase).filter(s => !('pushedAt' in s) || !('archived' in s) || !('commits14d' in s));
  assert(bad.length === 0, bad.length + ' entries missing pushedAt/archived/commits14d');
});
console.log('\ncomponents.js wiring (do the activity filters use tier===2?)');
const componentsSrc = fs.readFileSync(ROOT + '/lib/components.js', 'utf8');
check('every activity filter in components.js is tier === 2 (excludes dormant), never tier !== 0', () => {
  const filters = [...componentsSrc.matchAll(/filter\(p => [^)]*activityFor\(p\.code\)\.tier ([!=]==) (\d)/g)];
  assert(filters.length >= 2, 'found ' + filters.length + ' activity filters in components.js — structure changed, update this check');
  const bad = filters.filter(m => m[1] !== '===' || m[2] !== '2');
  assert(bad.length === 0, 'non tier===2 filters: ' + bad.map(m => m[0]).join(' | '));
});
check('HomePage active-projects list ranks only tier===2 entries', () => {
  const home = componentsSrc.slice(componentsSrc.indexOf('function HomePage'), componentsSrc.indexOf('function blogDate'));
  assert(/rankByActivity\(projects\.filter\(p => activityFor\(p\.code\)\.tier === 2\)\)/.test(home), 'HomePage no longer ranks a tier===2-filtered list');
});

console.log('\n' + (failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'));
process.exit(failures === 0 ? 0 : 1);
