# 247420 Technical Documentation

## Stack & Constraints

SPA with hash routing (`#/home` `#/projects` `#/p/<code>` `#/chat` `#/chat/<channelId>` `#/community` `#/tv` `#/skills` `#/skills/<id>` `#/blog` `#/oscraft`; `#/org` and `#/lore` are kept as aliases of projects and community so old links resolve). Pure ES6 modules, no polyfills, no external framework deps. The source tree runs as-is in modern browsers (local development); the deployed page is bundled in CI (see "The deployed bundle").

- **Error-first**: errors throw with context. No silent failures, no fallbacks.
- **No test files, ever.** Verification is live execution against real data: `node verify.mjs` loads the real `lib/projects.js` against the real `lib/showcase.json` and asserts on actual output. An assertion written next to its own fix can encode that fix's misreading, so "tests pass" only proves the code agrees with itself. Re-read the request's literal words and exercise the real system instead. Never create `*.test.js`/`*.spec.js`/`test/` or pull in jest/mocha/vitest/pytest.
- **`window.__debug`**: the SDK pre-defines it **read-only** — never reassign it, set properties (`window.__debug.foo = x`). It carries router/scheduler/video/player state.
- **Content authenticity**: scrub LLM giveaways (buzzwords, clichés) from site copy, but preserve em dashes, the stoner-aesthetic branding, jargon, and frozen git history.

## Modules

| File | Role |
|---|---|
| `lib/components.js` | Home, projects, project, skills, blog, oscraft pages + the route map. `Shell()` (also `window.__shell`, so `chat.js`/`community.js`/`tv-page.js` reuse chrome without a circular import) wraps `AppShell` with the nav and a crumb (trail shown only below top level) whose right slot holds the music toggle (icon-only at <=480px; omitted on `#/tv`, where music is paused). Router comes from the SDK. |
| `lib/room.js` | Single source for the server: `ROOM` (zellous server id, guild id, invite code, relays), `DISCORD_INVITE`, zellous/discord deep links, and `loadRoom()` (live state, see "Community and the zellous bridge"). `verify.mjs` fails if any other file hardcodes an invite or zellous URL. |
| `lib/chat.js` | `#/chat` (full-height keyed zellous iframe, `#chat-about` below), `RoomPanel`, `ChannelsPanel`, bridge/trust fact panels. |
| `lib/chat-frame.js` | zellous embed URL (`?embed=1&theme=&room=` or `&server=&channel=`) and its postMessage link (`openChannel`, `setTheme`; contract in zellous `docs/notes/embed.md`). |
| `lib/home-screen.js` | Home TV preview: muted video following the schedule, respects save-data and reduced motion. |
| `lib/community.js` | CommunityPage + `JoinLink`; blog cache loader (error-first: a failed fetch logs and sets `blogError()`). |
| `lib/tv-page.js` | TvPage markup (stage, now/next, controls, tie-in panel). Player logic stays in `main.js`/`video.js`. |
| `lib/music.js` | Persistent background audio loop, user-toggleable from the crumb button, paused while TV is active. |
| `lib/skills.js` | Curated public skills; source-backed copy and skill/prompt CTAs. |
| `lib/projects.js` | Catalog (SSOT, each entry has `sub`/`body` plus `recent`/`recentAt` from that repo's own commit log; see "Don't date the copy") + `CATEGORIES` + showcase enrichment + `activityFor`/`rankByActivity`. `loadShowcase()` throws on a failed fetch and exposes `showcaseError()`. |
| `lib/scheduler.js` | Time parsing, slot calc, UTC sync. `getCurrentSlot`/`getUpcomingSlots` feed the TV now/next strip. |
| `lib/video.js` | Native HTML5 `<video>` player abstraction (replaced the Schwelevision orchestrator). Loads the full 183-week rotation from `lib/week-schedules.js`, flattens the selected week's 7-day slots into absolute week seconds, and plays with sub-hourly seek precision. |
| `lib/week-schedules.js` | Generated compact runtime module: 183 weeks, 7,800 slots, all playable URLs, no descriptions. Source archive is `tv/schedule_weeks/station_1/weeks.br` + `manifest.json`; restore with `node scripts/restore-week-schedules.mjs --write`. |
| `main.js` | SPA entry, route registration, `renderNowNext`/`renderTv`. Enforced `<= 200` lines by verify.mjs. |
| `styles.css` | Site-only surfaces on top of SDK CSS (~190L). |
| `theme.css` | The site look, matching zellous: its dark/light tokens and system type copied from the SDK's `community-app.css` (`--g3-*`), a left channel-style sidebar above 1100px, a top bar below, rows, TV, home and chat layout. Change it with zellous so the embed in `#/chat` stays seamless. |
| `schedule.json` | Sub-hourly broadcast montage. |
| `verify.mjs` | Live-execution verification (see above). |
| `scripts/fetch-showcase.mjs` | Pulls `__site__` JSON from each project's gh-pages + GitHub stars/`pushed_at`/`archived`/`commits14d` → `lib/showcase.json`. Path-resolved off its own `__dirname`, so it runs in any checkout. Authenticates via `GITHUB_TOKEN` (60 → 5000 req/hr). Counts `commits14d` with `isSubstantive()`. Any GitHub API failure exits 1 **before** writing, so the deploy keeps the committed showcase instead of publishing zeroed stars/activity. |
| `scripts/lib/sweep.mjs` | SSOT for what does **not** count as work. See "Meaningful Update" below. |
| `scripts/sync-catalog.mjs` | **Report-only** catalog drift detector. Never edits the catalog. |
| `scripts/check-pipeline.mjs` | Exits non-zero if either workflow file is missing. |
| `scripts/lint-glyphs.mjs` | Decorative-glyph guard; em dash is allowed branding. |
| `scripts/fetch-blog-posts.mjs` | Caches YAML post metadata and Lexical paragraph/heading/quote blocks from `AnEntrypoint/247420-blog/content/posts` into `lib/blog-posts.json`; `#/blog/<slug>` renders posts internally. Missing cache currently renders the unavailable-posts state. |

Schedule format — flat array of `{ t: number, v: string, d: number, title: string, url?: string, kind?: string, seek?: number }`; `t` is seconds since UTC day start. A slot runs from its `t` to the next entry’s `t` (last ends at 86400), with playback offset `(seek || 0) + elapsed`; ads use only elapsed. Missing URLs and explicit `static` entries play static.

Full TV rotation — the live player uses the 183-week archive, not `schedule.json`. `tv/schedule_weeks/station_1/weeks.br` is one Brotli-compressed concatenation of all original week JSON files; `manifest.json` records offsets, sizes and SHA-256 hashes. `lib/week-schedules.js` is generated from that archive with descriptions stripped, and imports as an ES6 module in development; the deployed bundle carries only the precomputed pool. Week 1 starts `2025-10-11T00:00:00Z`; `getCurrentWeek()` rotates modulo 183. Each week has a 7-day clock (`monday`…`sunday`) with sparse hourly slots; slots are flattened to `dayIndex * 86400 + clock`, clipped at the next slot, and played with elapsed seek. Gaps fall back to `/static.mp4`. `schedule.json` remains in the tree as a separate legacy one-day montage but is not loaded by the player.

## CI/CD — how 247420.xyz gets built and deployed

`ci.yml` (on push + PR): `node scripts/check-pipeline.mjs`, `node verify.mjs`, `node scripts/lint-glyphs.mjs`, then `npm ci` + `node scripts/build.mjs`. No suite.

`deploy.yml` (on push to `main` + `workflow_dispatch`): refresh showcase (`continue-on-error: true`) → pipeline guard → copy the tree to `_site` → `node scripts/build.mjs _site` → Pages deploy.

```bash
mkdir -p _site
rsync -a --exclude='_site' --exclude='.git' --exclude='.gm' --exclude='saved_videos' --exclude='node_modules' --exclude='.github' . _site/
touch _site/.nojekyll
```

`CNAME` (containing `247420.xyz`) in repo root tells Pages the custom domain; `.nojekyll` disables Jekyll. `.gm` is excluded so orchestrator state never reaches a public site.

### The deployed bundle

`scripts/build.mjs <out>` writes one `index.html` (all JS, CSS and data inline) and `sw.js`. Added for first-load speed: keep it one file, and keep the dev path (unbundled `index.html` + `main.js`) working. Fonts and the favicon are data URIs and the build fails if the CSS still names a file; `sw.js` is separate because browsers require it, and video and music stream on demand.

- The SDK is built from source at the commit `index.html` pins (fetched into `node_modules/.cache`). `scripts/bundle/sdk.js` lists the components bundled: **a new `C().X` or `ds.x` must be added there** or it is undefined only in production.
- `lib/data-source.js` is the one place the site reads showcase, blog and TV pool data; the build swaps it for inline values, and precomputes `buildPool` so the 2.6 MB week archive never ships.
- PurgeCSS trims the SDK stylesheet only. A class name assembled at runtime (`'seg' + n`) is invisible to it: site CSS is never purged, and SDK prefixes are safelisted in the build.
- The first paint comes before the schedule work (`afterPaint` in `lib/video.js`); music is `preload="none"`; the home video starts after `load`.
- `sw.js` serves the cached page first and refreshes it behind, so a deploy shows on a visitor's second load.
- Pages compresses with gzip only (witnessed with `Accept-Encoding: br`). Brotli needs a CDN in front of the domain.
- Check a build change by comparing computed styles of every element between the source tree and `_site`, including TV guide, theatre and phone width.

### DNS (gen.xyz registrar)

- Four A records `@` → `185.199.108.153`, `.109.153`, `.110.153`, `.111.153`
- CNAME `www` → `anentrypoint.github.io`
- TXT `_github-pages-challenge-lanmower.247420.xyz` = `7fd255132d4991c2fdd208aea097d1`
- TXT `_github-pages-challenge-AnEntrypoint.247420.xyz` = `4c2cad18b03f67d1b764f1ab404330` (org owns the repo, so org-side verification is required)
- **Outstanding:** no AAAA records. GitHub's current set is `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`. Needs registrar access nobody holds in-repo. Site works without them — this is forward-compat hardening, not an outage.

### A "certificate error" means Pages is off, not TLS

GitHub serves its shared `*.github.io` cert for any hostname with no Pages site bound, so `SEC_E_WRONG_PRINCIPAL` / "certificate doesn't match" almost always means nothing is published. Witnessed 2026-10-06: DNS and both challenge TXTs were correct the whole time, yet `has_pages` was `false` and remote `main` had been reset to one squashed `Initial commit` (c2a7513) that dropped `.github/`.

Diagnose in this order — each step isolates one cause:

1. `openssl s_client -connect 247420.xyz:443 -servername 247420.xyz </dev/null | openssl x509 -noout -ext subjectAltName` — a SAN covering `247420.xyz` means the cert is fine; only `*.github.io` means nothing is bound.
2. `curl -sS http://247420.xyz/` — GitHub's "Site not found" body confirms no Pages site.
3. `gh api repos/AnEntrypoint/247420/pages` — a 404 here is the smoking gun.
4. Only then DNS.

Recovery: `gh api -X POST repos/AnEntrypoint/247420/pages -f build_type=workflow`, restore both workflows, push, then `gh api -X PUT repos/AnEntrypoint/247420/pages -f cname=247420.xyz`. `https_enforced` flips to `false` on its own while the cert provisions — re-set it to `true` after (~10 min to `approved`, covers apex + www).

`.gitignore` (`node_modules/`, `_site/`, `.gm/`, `.agentplug-kv/`) is load-bearing: without it, deep `.gm/browser-*` paths exceed Windows MAX_PATH and crash tooling.

## Design SDK — use the kit, never a local reimplementation

`anentrypoint-design` ships chrome + content components on `window.ds.components` (alias `C`): `Topbar`, `Crumb`, `Side`, `Status`, `AppShell`, `Brand`, `ThemeToggle`, `Btn`, `Chip`, `Glyph`, `Dot`, `Rail`, `Heading`, `Lede`, `Panel`, `Row`, `RowLink`, `Section`, `Hero`, `Install`, `Receipt`, `Changelog`, `WorksList`, `WritingList`, `Manifesto`, `Kpi`, `Table`, `Form`, `HomeView`, `ProjectView`, plus `applyTheme`/`getTheme`/`resolvedTheme`/`initTheme` (`auto | paper | ink`).

Rules:

1. **No reinvention.** Don't hand-roll a local `Topbar()`, `.expo-card`, or `.project-hero` where the SDK ships one.
2. **Class names are the SDK's** — `.row`/`.code`/`.title`/`.sub`/`.meta`, `.panel-head`, `.cli`/`.prompt`/`.cmd`, `.ds-prose`, `.ds-manifesto`.
3. **Local CSS**: surfaces go in `styles.css`; the visual identity (tokens, type, layout restyle of SDK classes) goes in `theme.css`, loaded last and scoped to `.ds-247420`.
4. **Forbidden:** inline `style="..."` on SDK-rendered elements (`.panel`, `.row`, `.app-*`). SDK changelog v0.0.99 + this file ban it — use a class.

**Theme:** `<html class="ds-247420" data-theme="auto">` is canonical; the SDK auto-inits and writes `data-theme` back. `theme.css` recolours by setting SDK tokens for paper, ink and auto, not by painting `html`/`body`.

**SDK CDN**: `index.html` (CSS and JS) and `main.js` (`Router`) load `dist/247420.{css,js}` from jsDelivr **pinned to a commit SHA**, not a branch: `https://cdn.jsdelivr.net/gh/AnEntrypoint/design@<sha>/dist/...`. A floating `@main` is unusable — jsDelivr caches a branch ref for up to 12h *regardless of purge* (a purge forces a Cloudflare MISS, but jsDelivr's backend re-serves its own still-stale resolution of what `main` points to). SHA-pinned URLs come back `cache-control: immutable`, so they never go stale — and never advance, so bumping the pin is a deliberate act. unpkg's npm package is dead: `registry.npmjs.org/anentrypoint-design/latest` is unavailable, so npm is not a source. `scripts/bump-sdk-pin.mjs` does not exist — bump the three URLs by hand.

**Current pin: `f53a1125b894623994ca8001caca6855922013b8`** — design `main`, **v1.0.34**, 2026-10-06; dist is JS 582,445 B / CSS 580,420 B. It replaced `4349f3af…`, an *orphaned* pin: that SHA no longer exists in `AnEntrypoint/design` (commits API 422 "No commit found for SHA"), yet jsDelivr served it 200/`immutable` from cache alone — the site's styling depended on a CDN cache entry, and an eviction would have dropped all SDK CSS/JS at once. Check a pin still resolves upstream before trusting it; "it loads" is not evidence. The 1.0.x jump was browser-witnessed and moves two things any visual check will notice: hero `h1` is **56px** (was 116px — `--hero-title-size` replaced `--fs-hero-2xl`) and ink `body` background is **rgb(15,15,15)** (was rgb(26,26,26)).

### Agentic skills & disciplines

`lib/skills.js` is the curated SSOT for lean, dada, engage, gm, faiku, and pimpmyskill. `#/skills` lists them; `#/skills/<id>` opens one with use guidance and source links. Home uses the shared SkillsPanel. Curation is independent of commit activity. gm is also a catalog project (it is software, not only a skill) and appears in works like any other repo; lean is a skill only. Faiku and pimpmyskill are copyable prompts at their public Pages sites, not packaged skill files. Do not expose private skill repositories through public CTAs. Keep all summary rows directly inside `.row-list`; no new CSS is needed.

### Kit mapping

| Page | Kit | Grammar |
|---|---|---|
| `#/skills` / `#/skills/<id>` | `project_page` narrow | Heading+Lede, Panels per skill, use guidance, skill/prompt + source actions |
| `#/home` | own | `.station` masthead (mark, lede, chat/discord buttons, `HomeScreen`) + compact `RoomPanel` three-up + `.home-split` (latest work, skills) + "active projects" (tier 2, click-to-expand rows) |
| `#/projects` | `gallery` | `C.Side` jump-nav + one Panel per category with a one-line blurb; rows show active / quiet / archived |
| `#/p/<code>` | `project_page` | `C.Side` rail + eyebrow `code / category` + h1/Lede/body + what's new + chips/actions + install + quickstart + features + `C.Receipt` (incl. status) + contribute (issues, chat, discord) |
| `#/chat` | full height | `.chat-bar` (status, how it works, new tab, discord) + keyed `iframe.chat-frame`, then lede + bridge/trust facts + source. |
| `#/community` | `project_page` narrow | Heading + Lede with live member count + the guild's own description as a quote + RoomPanel + ways in + ChannelsPanel + house rules |
| `#/tv` | none | `.tv-stage` + `.tv-nownext` strip + `.tv-guide-overlay` + "how the channel works" Panel; theatre exits by button or Esc; fullscreen calls `requestFullscreen()` on `.tv-stage`; the player re-inits whenever the stage no longer holds its video |
| `#/oscraft` | `project_page` narrow | links `https://lanmower.github.io/oscraft/` (now the bevy-jayzee wasm client; the old `/js/client/play.html` 404s) and the source repo; no iframe |

No KPI strips, manifesto sections, decorative chips, uppercase eyebrows or slogan heroes: those read as generated filler and were removed on purpose. Copy states what a thing does, in lowercase site voice, with numbers only where they are measured. **Don't date the copy**: no founding year, months, day ranges ("december 19-21", "on 2026-11-26") or "in the last 14 days" in user-facing text or catalog `sub`/`body`/`recent`, and no date tags. `recent` (shown as "what's new") is written in the present tense as what the project has; `recentAt` only orders "latest work" and is never displayed. Blog post dates and live readings ("heartbeat 13s ago", "this week") are the exceptions.

## Community and the zellous bridge

The 247420 Discord guild (`367741339393327104`; copy never states a founding year or a fixed member count — counts are live) is bridged both ways to a zellous server by `zellous-discord`. zellous is a Discord-like client on public Nostr relays at `https://anentrypoint.github.io/zellous/nostr-chat/`. Deep links: `?room=<serverId>` opens the join preview, `?server=<serverId>&channel=<channelId>` opens a channel. The app sets no frame-ancestors/X-Frame-Options, so `#/chat` embeds it; the iframe must stay keyed (`zellous-frame`) or the 60s room refresh reloads it and drops the user's session. A keyless visitor reads first and picks a key on joining (embed mode); keys live in the frame's storage partition for 247420.xyz.

`loadRoom()` (`lib/room.js`) reads, in parallel, with a 60s cache and `Promise.allSettled` so one source failing still shows the other (failures `console.error` and set `discordError`/`bridgeError`, never a fake number):
- Discord: `discord.com/api/v10/invites/<code>?with_counts=true` (members, online, guild description) and `discord.com/api/guilds/<id>/widget.json` (voice channels, members in voice). Both send CORS for any origin.
- Nostr (kind 30078, author = server owner `988af764…`): `zellous-discover:<serverId>` (discover listing), `zellous-channels-bridge:<serverId>` (bridged channel list), `zellous-member:<serverId>:<pubkey>` (verifies the bridge key holds the `bridge` role), `zellous-voice-guests:<roomId>` heartbeats (bridge "up" if one is <11 min old: the bridge was measured beating every 2.5 to 5 min). Weekly activity counts kind 42 events whose `#e` is `sha256(serverId + ':' + channelId)`. NSFW channels are filtered out.

`window.__debug.room()` returns the live state. Rule for anyone probing this: **never join the bridged server or open its voice from an automated browser** — joining publishes a "joined the party" message into the Discord channel. Read-only relay queries and the join preview are safe.

### Caveats that cost someone a session

- **Mobile viewport-height clamp**: SDK `.app` is `100vh`/`overflow:clip` with inner-scrolled `.app-main` below desktop width, trapping mobile content. Fix: `@media(max-width:900px)` overrides scoped to `.ds-247420` release the clamp. Cap at 900px so desktop inner-scroll survives.
- **`.app-main` flex-column shrink**: children default to `flex-shrink:1`, so a tall panel gets squashed and later siblings overlap. Fix: `.ds-247420 .app-main > * { flex: none }`.
- **Row stacks live in `.row-list`, never loose in `.panel-body`**: SDK 1.0.34 ships `.row-list > .row + .row { border-top: 1px solid var(--rule); border-radius: 0 }` with `var(--r-1)` (8px) on the outer corners only. It is a **direct-child** selector, so wrapping each row in its own `<div>` silently disables it and rows fall back to detached pills — `div.row-list` must be the direct parent of every `.row` (home works, lore, blog, org categories, community rooms, project features). Expanded work detail goes *inside* the row as `div.ds-row-detail` (SDK class, `grid-column: 1/-1`). Hand-rolled as a `div` on purpose: `C().Row({ detail })` wraps its children in a **`<pre class="ds-row-detail">`** on 1.0.34 (witnessed: `Qe("pre",{class:"ds-row-detail"},pe)`, and `ds.applyDiff` emits `<pre class="ds-row-detail"><p class="ds-work-body">…`), which is wrong markup for block children. The class itself is identical either way (`font-family: var(--ff-mono); white-space: pre-wrap; margin-top: var(--space-2)`, so `<pre>` and `<div>` measure the same). `.work-detail`, `.work-detail-chips`, `.ds-work-body`, `.ds-work-actions` are SDK classes; never re-declare them locally.
- **Project crumb leaf must be `p.code`, not `p.title`** — otherwise the leaf duplicates the `h1`.
- **Hand-rolled rows are deliberate, not a gap**: `C().Row` → `div.row > .code + .title[.sub] + .meta`, `C().RowLink` → `a.row[href] > .code + .title[.sub] + .meta`, and `Row` takes a vnode `title`, `active`, `onClick` and `detail: [...]` — every local row stack (home, lore, blog, org, community rooms, project features) maps 1:1. Two differences keep them hand-rolled: the kit wraps `detail` in a `<pre>` (wrong for block children), and it injects `title="…"` tooltips on `.title`/`.sub`. So converting is a behaviour change, not a fix — keep the hand-rolled form (SDK class names, `<div>` detail, no tooltips) unless the kit gains a way to suppress both. Re-derive this on a pin bump instead of trusting it: it was asserted here once as "no `<pre>`", which is false.
- **`.crumb-right`**: the kit already ships `margin-left: auto` on it twice — `.ds-247420 .app-crumb .crumb-right` (plus `color: var(--fg-3); flex: 0 0 auto`) and `.ds-247420 .app-chrome > .app-crumb > .crumb-right` — and resets it to `0` inside **`@container (max-width: 900px)`**, a container query on `.app` (which the kit gives `container-type: inline-size`), not a viewport media query and not limited to the merged chrome band. At `@media (max-width: 480px)` the merged-chrome variant also gets `flex: 0 100 auto`. The local rule therefore supplies only `display:flex; gap:8px; align-items:center` for the right slot (now the music toggle) — never re-declare `margin-left`. Keep *this* rule scoped to `.ds-247420`; scoping is not universal here either — `styles.css` still carries ~32 unscoped rules (`.g-*` glyph helpers, `.project-*`, `.tv-*`, `.schedule-slot`, `.crumb-link`, `.panel-head-link`) that predate the scope convention and are unscoped by inertia, not by rule.
- **A local rule that duplicates an SDK declaration is usually inert, not an override**: cascade is decided by specificity, so `.ds-247420 .community-row .sub` (0,3,0) never beat the kit's `.ds-247420 .panel .row .title .sub` (0,5,0) — computed `margin-top` was the SDK's 6px (`--space-1-75`), not the local 2px. Judge a suspected overwrite by reading the **computed value** on the live element, never by the rule's presence in `styles.css`. A sweep for overlaps is only meaningful comment-stripped and per-selector: parsing `styles.css` with comments intact turns the header comment into one giant "selector" that matches every class named in it (36k spurious hits).
- **Tap targets**: the kit ships `min-height:44px` for `.app-topbar nav a`, `.ds-seg-btn` and `.app-side a`; `.chip` (26px) does not, and it ships as a link in `.project-chips`, so that one floor stays local. Re-check on every pin bump — a floor added upstream is a rule to delete here.
- **Merged chrome bar**: `AppShell` folds `topbar`+`crumb` into one `.app-chrome` band (~63px) when both are passed; either alone renders standalone. Its bug shape is two stacked `<header role="banner">` — assert `headerCount === 1`, and don't diagnose a minified bundle by substring count (use a structural regex against known-good source).

## Featured = actually active, and "meaningful" is a commit-message judgment

The home "active projects" list ranks by GitHub **activity**, not stale stars; `#/projects` lists everything but labels each row active / quiet / archived from the same tiers. `fetch-showcase.mjs` captures `pushed_at`/`archived`/`commits14d`; `lib/projects.js` exports `activityFor(code)` (tier 2 active / 1 dormant / 0 archived) and `rankByActivity()` (tier → recency → stars). `activityFor` reads the **raw** showcase entry — `showcaseFor()` hides `missing` ones.

The page filters are `tier === 2`, not `tier !== 0`: dormant must be **excluded**, not merely deprioritized. `tier !== 0` let months-dormant repos render unranked — that recurred at least four times (2026-05-01, 06-04, 06-21, 08-13, 10-06) because each round re-fixed ranking without re-deriving "what counts as active" from the user's literal words.

**`pushed_at` is polluted** by mechanical org-wide sweeps (malware-payload removal, `.gm` cleanup) that touch every repo the same day. So the add/remove rule — add repos with meaningful work in 14 days, drop catalog entries with none in 60 — cannot be decided from `pushed_at` or a raw commit count. `awesome-github` showed 47 commits in-window, every one `chore: refresh trending tree`.

`scripts/lib/sweep.mjs` is the SSOT for what does **not** count:

- `SWEEP_COMMIT_RE` — org-wide sweeps (malware removal, vendored `.gm` removal, `declaudeify`, showcase regen)
- `RELEASE_BUMP_RE` — `chore: release v1.3.10 [skip ci]`, version bumps
- `METADATA_ONLY_RE` — `Initial commit`, LICENSE adds
- `AUTO_REFRESH_RE` — `chore: refresh …`

`isSubstantive()` combines all four exclusions and is used by both `sync-catalog.mjs` and `fetch-showcase.mjs`, so the catalog report and the site's active tier agree.

`scripts/sync-catalog.mjs` prints ADD / REMOVE / resulting size and **never edits** `lib/projects.js`; adding an entry still needs a hand-written `sub`/`body`. Knobs: `ADD_WINDOW_DAYS` (14), `REMOVE_WINDOW_DAYS` (60), `MIN_SUBSTANTIVE` (2), `ORG`.

**Lost-evidence caveat:** the 2026-09-03 squash reset several org repos to a lone `Initial commit`, so pre-squash work is invisible to any commit-window scan. A repo showing only `Initial commit` is indistinguishable from a dormant one — that's absent evidence, not evidence of inactivity. Removing it is a judgment call, not a measurement.

## Audit log

Compacted per INVARIANT 3 (this file exceeded 30kb on 2026-10-06). One line per session; detail lives in git history.

| Date | Notes |
|---|---|
| 2026-10-07 skills | Separate curated Skills navigation/list/detail routes for lean, dada, engage, gm, faiku, pimpmyskill; shared home/org feature panel; gm/lean omitted from general works/categories while legacy project routes remain. Witnessed 15 routes at 390px and 1536px. |
| 2026-05 to 08 | Baseline CI/DNS/routing; migration to SDK kits; merged chrome bar; activity ranking and the `tier === 2` fix; `verify.mjs` replaced source-echo tests; glyph guard; CDN moves (now jsDelivr by SHA). |
| 2026-10-06 audits | Catalog 44→37 (`sweep.mjs`, report-only `sync-catalog.mjs`); orphaned SDK pin replaced with `f53a112`; duplicated local CSS deleted in favour of SDK `.row-list` and tap floors. Lesson: judge an override by the computed value on the live element, and observe the case you describe. |
| 2026-11-10 org content | Catalog +29 repos (codes 099–127) from descriptions, Pages `__site__` metadata and commit messages; showcase refreshed to 66. TV/community copy corrected (the player uses the 183-week archive, not a live Discord clip queue). Witnessed at 1536px/390px; CI + deploy green on 23caa43. |
| 2026-10-07 comment sweep | Removed source documentation comments while preserving executable code, strings, shebangs and SDK CSS rules; kept verified music/blog/schedule behavior here and corrected the documented showcase-filter discrepancy. |
| 2026-12-22 content + zellous | Site rewritten from 12,686 org commits: catalog 66→68, copy re-derived from READMEs and commit logs, generated-looking design removed (KPI strip, manifestos, decorative chips, uppercase eyebrows, slogan hero, Google Fonts, floating music pill, false "1,300+ since 2018"). Added `#/chat` (zellous, per-channel deep links), `lib/room.js` live state, `#/projects`. Fixed dead oscraft URL, invalid installs, silent showcase/blog fetch failures, collector zeroing on API errors. Witnessed 12 routes × 1440/390 × paper/ink; chat iframe survives a forced refresh. PR AnEntrypoint/247420#1 (4af5325). SDK pin left at f53a112 (design main is 35b9cc7, unwitnessed). |
| 2026-12-23 undated copy | Owner: "the wording shouldnt be so date oriented". Rewrote 57 catalog fields from month/day-range narration ("december 19-21 added…", "on 2026-11-26…") to present-tense descriptions; dropped `2026-nov`/`wip` tags; replaced four "public description is empty" filler entries (solanaras, ccm, thorns, webrig) with copy from their READMEs. Pages: no founding year in hero/community/meta, "lately" → "what's new" with no last-commit date, latest-work rows show the code not a date, work-row meta open/close, receipt shows status not a 14-day count, projects/not-found/blog/oscraft ledes undated. Ported the music-hidden-on-TV idea from the unmerged `claude/gallant-hypatia-tsmvvo`. |
| 2026-12-27 redesign + embed | New look (`theme.css`, self-hosted fonts, station masthead with live TV, full-height chat); zellous embed mode (zellous a7e2901). Fixed TV not returning after leaving the page, clipped guide titles, no theatre exit on touch; corrected stale "voice hub" copy (zellous and wireweave are a mesh). Witnessed 390/820/1440 in both themes against a read-only live room. |
| 2027-01-01 bundle | Single inlined page built by esbuild in CI, service worker, TV week generation 202→76 ms (identical for 144 weeks). Local throttled phone: usable 0.8→0.5 s, 28→3 requests. |

**Witnessing a client-side change locally:** `python -m http.server` lets the browser cache the module graph, so an edit looks like it did nothing — serve with `Cache-Control: no-store`. And prefer the `cdp` verb over `browser` when a run must be trusted: `browser` was seen evaluating against a stale/blank document and swallowing the real `pageErrors`, and it hung past a 300s caller timeout twice. |

@.gm/next-step.md
