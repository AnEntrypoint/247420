import { projects, categories, showcaseFor, rankByActivity, activityFor, showcaseError } from './projects.js';
import { skills } from './skills.js';
import { CommunityPage, JoinLink, loadBlogPosts, blogPosts } from './community.js';
import { ChatPage, RoomPanel } from './chat.js';
import { TvPage } from './tv-page.js';
import { DISCORD_INVITE } from './room.js';

const C = () => (window.ds && window.ds.components) || {};
const h = (...a) => window.ds.h(...a);

const NAV_ITEMS = [
    ['Home', '/#/home'],
    ['Projects', '/#/projects'],
    ['Chat', '/#/chat'],
    ['Community', '/#/community'],
    ['TV', '/#/tv'],
    ['Skills', '/#/skills'],
    ['Blog', '/#/blog'],
];

const NAV_LABEL_BY_ACTIVE = { home: 'Home', projects: 'Projects', chat: 'Chat', community: 'Community', tv: 'TV', skills: 'Skills', blog: 'Blog' };

function onNav(label) {
    const entry = NAV_ITEMS.find(([l]) => l === label);
    if (entry) location.hash = entry[1].replace(/^\/?#/, '');
}

function Topbar(active) {
    return C().Topbar({
        brand: '247420',
        items: NAV_ITEMS,
        active: NAV_LABEL_BY_ACTIVE[active] || '',
        onNav,
    });
}

function MusicButton() {
    const m = window.__music;
    if (!m) return null;
    return h('button', {
        key: 'music',
        type: 'button',
        class: 'btn music-btn',
        'aria-pressed': m.enabled ? 'true' : 'false',
        title: m.enabled ? 'stop the background music' : 'play the background music',
        onclick: () => { m.toggle(); window.__router.render(); },
        'aria-label': 'background music'
    }, C().Icon('speaker', { size: 14 }), h('span', { class: 'music-btn-label' }, 'music'));
}

export function Shell({ active, trail = ['247420'], leaf, main, side = null, narrow = false }) {
    return C().AppShell({
        topbar: Topbar(active),
        crumb: C().Crumb({ trail, leaf, right: active === 'tv' ? [] : [MusicButton()].filter(Boolean) }),
        side,
        narrow,
        main: main.filter(Boolean)
    });
}
window.__shell = Shell;

export const ext = { target: '_blank', rel: 'noopener' };

function projectSlug(p) {
    return p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function findProject(idOrSlug) {
    if (!idOrSlug) return null;
    return projects.find(p => p.code === idOrSlug) || projects.find(p => projectSlug(p) === idOrSlug) || null;
}

function shortDate(iso) {
    const d = new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : ''));
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toLowerCase();
}

function firstSentence(text) {
    const m = String(text || '').match(/^.+?[.)](?=\s+[a-z0-9])/);
    return m ? m[0] : String(text || '');
}

function pagesUrl(p) {
    const sc = showcaseFor(p.code);
    return sc && sc.src || null;
}

function SkillsPanel() {
    return C().Panel({
        title: 'skills',
        count: skills.length,
        right: h('a', { class: 'panel-head-link', href: '/#/skills' }, 'all skills'),
        children: h('div', { class: 'row-list' }, skills.map(skill => h('a', { key: skill.id, class: 'row', href: '/#/skills/' + skill.id },
            h('span', { class: 'code' }, skill.kind.split(' ').pop()),
            h('span', { class: 'title' }, skill.name, h('span', { class: 'sub' }, skill.sub)),
            h('span', { class: 'meta' }, 'read')
        )))
    });
}

function SkillPanel(skill) {
    return C().Panel({
        title: skill.name,
        right: h('span', { class: 'panel-head-note' }, skill.kind),
        children: [
            h('p', { class: 'ds-prose' }, skill.body),
            h('p', { class: 'ds-prose' }, 'use it when ' + skill.useWhen),
            h('div', { class: 'ds-work-actions' },
                h('a', { class: 'btn-primary', href: skill.href, ...ext }, skill.action),
                h('a', { class: 'btn', href: skill.url, ...ext }, 'source')
            )
        ]
    });
}

function SkillsPage(state) {
    const id = state.params && state.params[0];
    const selected = id ? skills.find(skill => skill.id === id) : null;
    const main = id && !selected ? [
        C().Heading({ level: 1, children: 'no skill called "' + id + '"' }),
        h('a', { class: 'btn', href: '/#/skills' }, 'all skills')
    ] : [
        C().Heading({ level: 1, children: selected ? selected.name : 'skills' }),
        C().Lede({ children: selected ? selected.sub : 'agent skills and prompts we use on our own projects. each one is a plain file or a page you can read before you hand it to an agent.' }),
        ...(selected ? [SkillPanel(selected), SkillsPanel()] : skills.map(SkillPanel))
    ];
    return Shell({
        active: 'skills',
        trail: selected || id ? ['247420', h('a', { class: 'crumb-link', href: '/#/skills' }, 'skills')] : ['247420'],
        leaf: id || 'skills',
        narrow: true,
        main
    });
}

function WorkRow(p, opened, onToggle) {
    const isOpen = opened === p.code;
    const act = activityFor(p.code);
    const site = pagesUrl(p);
    return h('div', {
        key: p.code,
        class: 'row' + (isOpen ? ' active' : ''),
        onclick: (e) => { if (e.target.closest('a')) return; onToggle(isOpen ? null : p.code); }
    },
        h('span', { class: 'code' }, p.code),
        h('span', { class: 'title' }, p.title, h('span', { class: 'sub' }, p.sub)),
        h('span', { class: 'meta' }, act.commits14d ? act.commits14d + (act.commits14d >= 100 ? '+' : '') + ' commits' : (isOpen ? 'close' : 'more')),
        isOpen ? h('div', { class: 'ds-row-detail' },
            h('p', { class: 'ds-prose ds-work-body' }, p.body),
            p.recent ? h('p', { class: 'ds-prose ds-work-body' }, h('strong', {}, 'lately: '), p.recent) : null,
            h('div', { class: 'work-detail-chips' },
                ...(p.tags || []).slice(0, 4).map((t, i) => C().Chip({ key: i, tone: 'dim', children: t }))
            ),
            h('div', { class: 'ds-work-actions' },
                h('a', { class: 'btn-primary', href: '/#/p/' + projectSlug(p) }, 'project page'),
                h('a', { class: 'btn', href: p.url, ...ext }, 'source'),
                site ? h('a', { class: 'btn', href: site, ...ext }, 'live site') : null
            )
        ) : null
    );
}

function RecentPanel() {
    const recent = projects
        .filter(p => p.recent && activityFor(p.code).tier === 2)
        .sort((a, b) => (b.recentAt || '').localeCompare(a.recentAt || '') || activityFor(b.code).commits14d - activityFor(a.code).commits14d)
        .slice(0, 8);
    if (!recent.length) return null;
    return C().Panel({
        title: 'latest work',
        right: h('a', { class: 'panel-head-link', href: '/#/projects' }, 'all projects'),
        children: h('div', { class: 'row-list' }, recent.map(p => h('a', { key: p.code, class: 'row', href: '/#/p/' + projectSlug(p) },
            h('span', { class: 'code' }, shortDate(p.recentAt)),
            h('span', { class: 'title' }, p.title, h('span', { class: 'sub' }, firstSentence(p.recent))),
            h('span', { class: 'meta' }, 'more')
        )))
    });
}

function HomePage(state) {
    const live = rankByActivity(projects.filter(p => activityFor(p.code).tier === 2));
    const onToggle = (code) => { state.openedHomeCode = code; window.__router.render(); };
    const works = C().Panel({
        title: 'active projects',
        count: live.length + ' of ' + projects.length,
        right: h('a', { href: '/#/projects', class: 'panel-head-link' }, 'full index'),
        children: [
            h('p', { class: 'ds-prose panel-note' }, 'repositories with substantive commits in the last 14 days, busiest first. open one for what it is and what changed.'),
            live.length
                ? h('div', { class: 'row-list' }, live.map(p => WorkRow(p, state.openedHomeCode || null, onToggle)))
                : h('p', { class: 'ds-prose' }, showcaseError() ? 'the activity data did not load (' + showcaseError() + '), so nothing can be ranked. the full index still lists every project.' : 'loading activity data.')
        ]
    });
    return Shell({
        active: 'home',
        leaf: 'home',
        main: [
            C().Hero({
                title: '247420',
                body: 'a discord server that opened in october 2017, and the open-source projects its members publish on github as AnEntrypoint. this site lists that work, runs a tv channel that everyone watches on the same clock, and opens the server\'s chat in your browser through zellous.'
            }),
            RoomPanel({ compact: true }),
            RecentPanel(),
            works,
            SkillsPanel()
        ]
    });
}

function blogDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function blogBodyBlock(b, i) {
    if (b.type === 'heading') return h(b.tag || 'h3', { key: i, class: 'ds-prose' }, b.text);
    if (b.type === 'quote') return h('blockquote', { key: i, class: 'ds-prose' }, b.text);
    return h('p', { key: i, class: 'ds-prose' }, b.text);
}

function BlogPage(state) {
    const slug = state && state.params && state.params[0];
    const posts = blogPosts();
    if (slug) {
        const post = posts.find(p => p.slug === slug);
        return Shell({
            active: 'blog',
            trail: ['247420', h('a', { class: 'crumb-link', href: '/#/blog' }, 'blog')],
            leaf: post ? post.slug : 'not found',
            narrow: true,
            main: post ? [
                C().Heading({ level: 1, children: post.title }),
                C().Lede({ children: blogDate(post.publishedAt) }),
                h('section', { class: 'ds-section' }, (post.body || []).map(blogBodyBlock)),
                h('a', { class: 'btn', href: '/#/blog' }, 'all posts')
            ] : [
                C().Heading({ level: 1, children: 'no post called "' + slug + '"' }),
                h('a', { class: 'btn', href: '/#/blog' }, 'all posts')
            ]
        });
    }
    const first = posts.length ? blogDate(posts[posts.length - 1].publishedAt) : '';
    const last = posts.length ? blogDate(posts[0].publishedAt) : '';
    return Shell({
        active: 'blog',
        leaf: 'blog',
        narrow: true,
        main: [
            C().Heading({ level: 1, children: 'blog' }),
            C().Lede({ children: posts.length
                ? 'weekly summaries written from the org\'s git history, ' + first + ' to ' + last + '. the series stopped there; newer work is under latest work on the home page and on each project page.'
                : 'the post index did not load. it is a static file in this repository, lib/blog-posts.json.' }),
            posts.length ? C().Panel({
                title: 'weekly summaries',
                count: posts.length,
                children: h('div', { class: 'row-list' }, posts.map(p => h('a', { key: p.slug, class: 'row', href: '/#/blog/' + p.slug },
                    h('span', { class: 'code' }, blogDate(p.publishedAt)),
                    h('span', { class: 'title' }, p.title, p.description ? h('span', { class: 'sub' }, p.description) : null),
                    h('span', { class: 'meta' }, 'read')
                )))
            }) : null
        ]
    });
}

function ProjectsPage() {
    const groups = categories
        .map(c => ({ c, items: rankByActivity(projects.filter(p => p.cat === c.id)) }))
        .filter(g => g.items.length);
    const activeCount = projects.filter(p => activityFor(p.code).tier === 2).length;
    const side = C().Side({ sections: [
        { group: 'categories', items: groups.map(({ c, items }) => ({ label: c.label, href: '#cat-' + c.id, count: items.length })) },
        { group: 'links', items: [
            { label: 'github org', href: 'https://github.com/AnEntrypoint' },
            { label: 'skills', href: '/#/skills', count: skills.length },
            { label: 'oscraft', href: '/#/oscraft' },
            { label: 'discord', href: DISCORD_INVITE }
        ] }
    ] });
    const row = (p) => {
        const sc = showcaseFor(p.code);
        const stars = sc && sc.stars !== undefined ? sc.stars : p.stars;
        const tier = activityFor(p.code).tier;
        return h('a', { key: p.code, class: 'row', href: '/#/p/' + projectSlug(p) },
            h('span', { class: 'code' }, p.code),
            h('span', { class: 'title' }, p.title,
                h('span', { class: 'sub' }, p.sub),
                h('span', { class: 'row-status' + (tier === 2 ? ' g-green' : '') }, tier === 2 ? 'active' : tier === 1 ? 'quiet' : 'archived')
            ),
            h('span', { class: 'meta' }, stars > 0 ? stars + (stars === 1 ? ' star' : ' stars') : '')
        );
    };
    return Shell({
        active: 'projects',
        leaf: 'projects',
        side,
        main: [
            C().Heading({ level: 1, children: 'projects' }),
            C().Lede({ children: projects.length + ' repositories from the AnEntrypoint github org, grouped by what they are for. ' + activeCount + ' had substantive commits in the last 14 days and are marked active; the rest stay listed until they have gone 60 days without a push.' }),
            ...groups.map(({ c, items }) => C().Panel({
                title: h('span', { id: 'cat-' + c.id }, c.label),
                count: items.length,
                children: [
                    h('p', { class: 'ds-prose panel-note' }, c.blurb),
                    h('div', { class: 'row-list' }, items.map(row))
                ]
            }))
        ]
    });
}

function ProjectPage(state) {
    const slug = state.params && state.params[0];
    const p = findProject(slug);
    const { Heading, Lede, Panel, Chip, Install, Receipt } = C();
    if (!p) {
        return Shell({
            active: 'projects',
            trail: ['247420', h('a', { href: '/#/projects', class: 'crumb-link' }, 'projects')],
            leaf: 'not found',
            narrow: true,
            main: [
                Heading({ level: 1, children: 'no project called "' + (slug || '') + '"' }),
                Lede({ children: ['it may have left the catalog after 60 quiet days. ', h('a', { href: '/#/projects' }, 'back to projects')] })
            ]
        });
    }
    const sc = showcaseFor(p.code);
    const features = sc && sc.home && sc.home.features;
    const quickstart = sc && sc.home && sc.home.quickstart;
    const stars = sc && sc.stars !== undefined ? sc.stars : p.stars;
    const act = activityFor(p.code);
    const site = pagesUrl(p);
    const installCmd = p.install && p.install !== '-' ? p.install
        : (quickstart && quickstart.lines || []).find(l => l && l.kind !== 'cmt' && l.text)?.text || null;
    const category = categories.find(c => c.id === p.cat);

    const main = [
        h('div', { id: 'overview', class: 'project-head' },
            h('span', { class: 'project-eyebrow' }, p.code + ' / ' + (category ? category.label : p.cat)),
            Heading({ level: 1, children: p.title })
        ),
        Lede({ children: p.sub }),
        h('p', { class: 'ds-prose project-body' }, p.body),
        p.recent ? h('div', { id: 'lately' }, h('h3', {}, 'lately'), h('p', { class: 'ds-prose project-body' }, p.recent, p.recentAt ? ' (last commit ' + shortDate(p.recentAt) + ')' : '')) : null,
        h('div', { class: 'project-chips' }, ...(p.tags || []).slice(0, 5).map((t, i) => Chip({ key: i, tone: 'dim', children: t }))),
        h('div', { class: 'ds-work-actions project-actions' },
            h('a', { class: 'btn-primary', href: p.url, ...ext }, 'source'),
            site ? h('a', { class: 'btn', href: site, ...ext }, 'live site') : null
        ),
        h('div', { id: 'install' }, h('h3', {}, 'install')),
        installCmd && Install
            ? Install({ cmd: installCmd, copied: !!state.copiedInstall, onCopy: () => {
                navigator.clipboard.writeText(installCmd).then(() => {
                    state.copiedInstall = true;
                    window.__router.render();
                    setTimeout(() => { state.copiedInstall = false; window.__router.render(); }, 1200);
                }, (e) => console.error('copy failed', e));
            } })
            : h('p', { class: 'ds-prose' }, 'no one-line install. the README in the source has the steps.')
    ];
    if (quickstart && quickstart.lines && quickstart.lines.length > 1) {
        main.push(h('h3', {}, quickstart.heading || 'quick start'));
        main.push(h('div', { class: 'cli' }, ...quickstart.lines.flatMap((ln, i) => {
            if (!ln || !ln.text) return [];
            if (ln.kind === 'cmt') return [h('div', { key: 'l' + i, class: 'cli-cmt' }, ln.text)];
            return [h('div', { key: 'l' + i, class: 'cli-line' }, h('span', { class: 'prompt' }, '$'), h('span', { class: 'cmd' }, ln.text))];
        })));
    }
    if (features && features.items && features.items.length) {
        main.push(h('div', { id: 'features' }, h('h3', {}, features.heading || 'features')));
        main.push(Panel({ children: h('div', { class: 'row-list' }, features.items.map((f, i) => h('div', { key: i, class: 'row' },
            h('span', { class: 'code' }, String(i + 1).padStart(2, '0')),
            h('span', { class: 'title' }, f.name || f.title || '', h('span', { class: 'sub' }, f.desc || f.text || ''))
        ))) }));
    }
    main.push(h('div', { id: 'metadata' }, h('h3', {}, 'metadata')));
    if (Receipt) main.push(Receipt({ rows: [
        ['code', p.code],
        ['category', category ? category.label : p.cat],
        ['activity', act.tier === 2 ? act.commits14d + (act.commits14d >= 100 ? '+' : '') + ' substantive commits in 14 days' : act.tier === 0 ? 'archived' : 'quiet for 14 days'],
        ['stars', stars > 0 ? String(stars) : '0'],
        ['source', h('a', { href: p.url, ...ext }, p.url.replace(/^https?:\/\//, ''))],
        site ? ['site', h('a', { href: site, ...ext }, site.replace(/^https?:\/\//, ''))] : null
    ].filter(Boolean) }));
    main.push(h('div', { class: 'project-contribute' },
        h('p', { class: 'ds-prose' }, 'bugs and pull requests go to the repository. to talk it over first, ask in the discord or in the chat.'),
        h('div', { class: 'project-contribute-actions' },
            h('a', { class: 'btn', href: p.url + '/issues', ...ext }, 'issues'),
            h('a', { class: 'btn', href: '/#/chat' }, 'chat'),
            JoinLink({ variant: 'btn', label: 'discord' })
        )
    ));
    return Shell({
        active: 'projects',
        trail: ['247420', h('a', { href: '/#/projects', class: 'crumb-link' }, 'projects')],
        leaf: p.code,
        side: C().Side({ sections: [
            { group: 'on this page', items: [
                { label: 'overview', href: '#overview' },
                p.recent ? { label: 'lately', href: '#lately' } : null,
                { label: 'install', href: '#install' },
                features && features.items && features.items.length ? { label: 'features', href: '#features' } : null,
                { label: 'metadata', href: '#metadata' }
            ].filter(Boolean) },
            { group: 'links', items: [
                { label: 'source', href: p.url },
                site ? { label: 'live site', href: site } : null,
                { label: 'all projects', href: '/#/projects' }
            ].filter(Boolean) }
        ] }),
        narrow: true,
        main
    });
}

function OscraftPage() {
    const url = 'https://lanmower.github.io/oscraft/';
    return Shell({
        active: 'projects',
        leaf: 'oscraft',
        narrow: true,
        main: [
            C().Heading({ level: 1, children: 'oscraft' }),
            C().Lede({ children: 'oscraft is the game the bevy port is checked against. its Pages build now serves the bevy-jayzee WebAssembly client, which runs full-window in its own tab.' }),
            C().Panel({
                title: 'play',
                children: [
                    h('p', { class: 'ds-prose' }, 'the client is a Rust build of the game rules on Bevy, compiled to WebAssembly. the moba rules (draft, lanes, shop) were ported in december; see the bevy project page for what changed.'),
                    h('div', { class: 'ds-work-actions' },
                        h('a', { class: 'btn-primary', href: url, ...ext }, 'open oscraft'),
                        h('a', { class: 'btn', href: '/#/p/bevy' }, 'bevy project page'),
                        h('a', { class: 'btn', href: 'https://github.com/lanmower/oscraft', ...ext }, 'source')
                    )
                ]
            })
        ]
    });
}

export const pages = {
    home: HomePage,
    projects: ProjectsPage,
    org: ProjectsPage,
    p: ProjectPage,
    chat: ChatPage,
    community: CommunityPage,
    lore: CommunityPage,
    tv: TvPage,
    skills: SkillsPage,
    blog: BlogPage,
    oscraft: OscraftPage
};
