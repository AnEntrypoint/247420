# 247420

the site for the 247420 discord server and the open-source projects its members
publish on github as [AnEntrypoint](https://github.com/AnEntrypoint).

live at **[247420.xyz](https://247420.xyz)**.

## the server

247420 is a discord server. it describes itself as "the brain
casino. 24 hours a day, 7 days a week, 420 ideas a minute." most of the projects
listed on the site started as a message in one of its channels.

there are two ways in:

- **discord:** [discord.com/invite/c9VV59MKNr](https://discord.com/invite/c9VV59MKNr)
- **the browser, no discord account:** [247420.xyz/#/chat](https://247420.xyz/#/chat)
  opens the server in [zellous](https://github.com/AnEntrypoint/zellous), a chat client
  that runs on public nostr relays. [zellous-discord](https://github.com/AnEntrypoint/zellous-discord)
  bridges the two both ways: text, threads, reactions, edits, deletes, and voice. the
  server is also listed on zellous discover as `247420`.

the home, community and chat pages show the server as it is right now: member and
online counts from discord's public invite and widget endpoints, who is in voice, the
bridge's heartbeat, and how many bridged messages each channel saw this week,
read straight from the relays. nothing on those pages is a hardcoded number.

## what this repo is

a single-page app with no framework: plain ES6 modules that run unbundled in development and are bundled into one page with esbuild for deploy,
rendering through the [anentrypoint-design](https://github.com/AnEntrypoint/design)
SDK, with hash routing.

| route | what it shows |
|---|---|
| `#/home` | the server right now, latest work, the actively developed projects, skills |
| `#/projects` | the full catalog by category, with active / quiet / archived status |
| `#/p/<slug>` | one project: what it is, what's new, install, metadata |
| `#/chat` | the server in zellous, embedded; `#/chat/<channel>` opens one channel |
| `#/community` | the server, its channels, ways in, house rules |
| `#/tv` | a tv channel on a shared UTC clock, from a 183-week archive |
| `#/skills` | the agent skills (gm, lean, dada, engage, faiku, pimpmyskill) |
| `#/blog` | the blog archive |

## run it

```bash
git clone https://github.com/AnEntrypoint/247420
cd 247420
python -m http.server 8420
```

then open http://localhost:8420. there is no install step.

`node verify.mjs` checks the real modules against the real data (it is not a test
suite), `node scripts/lint-glyphs.mjs` guards against decorative glyphs, and
`node scripts/check-pipeline.mjs` checks both workflows exist. CI runs all three on
every push.

## the catalog

`lib/projects.js` lists every project. a project counts as active when its repo had
at least two substantive commits in the last 14 days; release bumps, org-wide sweeps
and auto-refresh commits don't count (`scripts/lib/sweep.mjs`).
`node scripts/sync-catalog.mjs` reports repos to add or drop and never edits the
catalog itself. the deploy refreshes stars and activity into `lib/showcase.json`.

## contribute

clone a project, run it, and say where it broke: in the chat, on discord, or in an
issue or pull request on the repo.
