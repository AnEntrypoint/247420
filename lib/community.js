import { DISCORD_INVITE, roomState } from './room.js';
import { RoomPanel, ChannelsPanel } from './chat.js';

const C = () => (window.ds && window.ds.components) || {};
const h = (...a) => window.ds.h(...a);
export { DISCORD_INVITE };

const GUILD_DESCRIPTION = '247420 \u2014 the brain casino. 24 hours a day, 7 days a week, 420 ideas a minute. creatives post, priests riff, the eye remixes, someone always ascends. no bedtime, no badtime, no bathroom breaks (lie).';

let _blogPosts = null;
let _blogPostsPromise = null;
let _blogError = '';

export async function loadBlogPosts() {
    if (_blogPosts) return _blogPosts;
    if (_blogPostsPromise) return _blogPostsPromise;
    _blogPostsPromise = fetch('/lib/blog-posts.json', { cache: 'no-cache' })
        .then(r => { if (!r.ok) throw new Error('blog-posts.json ' + r.status); return r.json(); })
        .then(data => { if (!Array.isArray(data)) throw new Error('blog-posts.json is not an array'); _blogPosts = data; return data; })
        .catch(e => { _blogError = e.message; console.error('blog index', e); _blogPostsPromise = null; return []; });
    return _blogPostsPromise;
}

export function blogPosts() { return _blogPosts || []; }
export function blogError() { return _blogError; }

export function JoinLink({ variant = 'btn-primary', label = 'join the discord', key } = {}) {
    return h('a', { key, class: variant, href: DISCORD_INVITE, target: '_blank', rel: 'noopener' }, label);
}

const WAYS_IN = [
    ['discord', 'join on discord', 'the invite opens on #welcome-please-remove-shoes. say hi there; discord asks new members to accept the rules first.', DISCORD_INVITE, true],
    ['browser', 'use the chat page', 'no discord account needed. zellous runs in the page, mirrors the server both ways and asks only for a key it makes for you.', '/#/chat', false],
    ['zellous', 'find it on discover', 'already use zellous? the server is listed under discover as 247420.', '/#/chat', false],
    ['github', 'open an issue or a pull request', 'every project on this site is a public repository under AnEntrypoint.', 'https://github.com/AnEntrypoint', true]
];

const HOUSE_RULES = [
    ['post the rough draft', 'half-finished work is welcome. say what is broken when you post it.'],
    ['keep it funny', 'jokes are part of how the room talks, and part of how the docs get read.'],
    ['show how you know', 'a claim about code comes with the command you ran and what it printed.'],
    ['same input, same output', 'deterministic beats clever. "it usually works" is not done.'],
    ['make it inspectable', 'if you cannot look at it while it runs, it is not finished. this site puts its state on window.__debug.'],
    ['write down what broke', 'include the failure and the part you do not understand yet.']
];

export function CommunityPage() {
    const { Heading, Lede, Panel } = C();
    const d = roomState().discord;
    const row = (key, code, title, sub, href, external) => h(href ? 'a' : 'div', { key, class: 'row', ...(href ? { href } : {}), ...(external ? { target: '_blank', rel: 'noopener' } : {}) },
        h('span', { class: 'code' }, code),
        h('span', { class: 'title' }, title, h('span', { class: 'sub' }, sub)),
        h('span', { class: 'meta' }, href ? 'go' : '')
    );
    return window.__shell({
        active: 'community',
        leaf: 'community',
        narrow: true,
        main: [
            Heading({ level: 1, children: 'community' }),
            Lede({ children: '247420 opened as a discord server in october 2017 and is still mostly that: ' + (d ? 'about ' + d.members.toLocaleString('en-US') + ' members' : 'a little over a thousand members') + ' posting clips, half-built tools, music and arguments about all three. most of the projects on this site started as a message in one of its channels.' }),
            h('blockquote', { class: 'ds-prose community-quote' }, (d && d.description) || GUILD_DESCRIPTION, h('cite', {}, 'the server\'s own description')),
            RoomPanel(),
            Panel({
                title: 'ways in',
                children: h('div', { class: 'row-list' }, WAYS_IN.map(([code, title, sub, href, external]) => row(code, code, title, sub, href, external)))
            }),
            ChannelsPanel(),
            Panel({
                title: 'house rules',
                count: HOUSE_RULES.length,
                children: h('div', { class: 'row-list' }, HOUSE_RULES.map(([title, sub], i) => row('r' + i, String(i + 1).padStart(2, '0'), title, sub)))
            })
        ]
    });
}
