# DESIGN-LOG: 247420 site improvement run (dada skill)

Run mode: Adaptive. Reason: the site serves a public community (Discord visitors, strangers arriving from the web), and the brief names approachability. Governing criterion: MAYA. The advanced pole is the work's ambition (the broadcast, the stoner-aesthetic branding, the rough-draft voice). The acceptable pole is that a stranger on a 390px phone can find the room and use the site.

Brief, one sentence: improve the 247420 public site in place, within AGENTS.md (SDK kit only, no build step, no test files, authentic copy).

Tooling inventory: the environment exposes no graph, diagram, workflow or knowledge-graph tool. Graph computed by reading the edge lines of references/anchor-graph.md. Panel run as general-purpose sub-agents, one per literary reference, at most three at a time, each filing `panel/<round>/<seat>.md`. Measurement by a Playwright script run in the container (Chromium pre-installed). Log persisted to this file only.

## Traversal Plan

Seed (labels copied verbatim from references/anchor-graph.md):
- Stance: `The Art of Looking Sideways (Alan Fletcher)`
- Rules: `Visual Hierarchy (Arnheim, Dondis)`, `Grid Systems in Graphic Design (Josef Müller-Brockmann)`, `WCAG 2.2 Contrast and Perceivability (W3C)`
- Breaker: `Making and Breaking the Grid (Timothy Samara)`
- Counterpoint, dotted edge: `Making and Breaking the Grid (Timothy Samara)` -.loosens.-> `Grid Systems in Graphic Design (Josef Müller-Brockmann)`
- Chain: Stance `The Art of Looking Sideways (Alan Fletcher)` -> Rule `Visual Hierarchy (Arnheim, Dondis)` -> Rule `Grid Systems in Graphic Design (Josef Müller-Brockmann)` -(dotted: loosens)- Breaker `Making and Breaking the Grid (Timothy Samara)`; Rule `WCAG 2.2 Contrast and Perceivability (W3C)` -(dotted: accessibility floor under)- Breaker `The End of Print (David Carson, Lewis Blackwell)`.

Premortem round R0: a WHOLE panel on the artifact as it stands, before any move. Seats: Critic Provocateur (Debord), Critic Usability (Krug), Critic Evidence (Cairo), Critic Provocateur (Shklovsky), Critic Inclusion (Holmes), Critic Inclusion (Mace), Critic Apollonian Order (Wölfflin). Dotted-edge pair present: Debord and Krug (`attacks smoothness favored by`). Required Adaptive composition: Provocateur, Inclusion, and at least 3 more chosen for maximum difference (Usability, Evidence, Apollonian Order).

Initial Frontier (pre-R0; updated after the panel):

| Candidate | Reached via | From anchor | Status |
|---|---|---|---|
| Remove the duplicate theme control on every page (crumb seg toggle vs topbar `theme: auto` button) | deletion: competing system, Fletcher's "look sideways" / Rams-style reduction (`less is a bore`) | Stance Fletcher | OPEN (to be judged by R0) |
| Mobile chrome: crumb chip and theme slot clip or wrap at 390px | incoming: WCAG floor | Rule WCAG 2.2 | OPEN |
| Fixed music toggle covers content at narrow widths | incoming: Visual Hierarchy (content must not be occluded) | Rule Visual Hierarchy | OPEN |
| Home stat tiles repeat the same figure (52, 52) | deletion | Rule Visual Hierarchy | OPEN |
| Empty right column of the home hero at 1536px | breaker, dotted counterpoint | Breaker Samara | OPEN (candidate BREAK) |
| TV stage blank in headless capture | not judgeable without playback | none | DEFERRED (needs a real media playback check) |

## Panel R0 (whole artifact, before any move)

Panel directory: scratchpad panel/R0/ (debord, krug, cairo, shklovsky, holmes, mace, wolfflin .md). All seven filed a verdict. Required seats: all present; dotted-edge pair Debord and Krug present.

| Seat | Verdict | Principal objection |
|---|---|---|
| Debord (Provocateur) | OBJECT | duplicate count tiles; join-only path on community; mobile chrome; fixed music control |
| Krug (Usability) | OBJECT | duplicate tiles; two music controls on TV; mobile chips and corners; fixed control covers content |
| Cairo (Evidence, measured) | OBJECT | status chip scrollWidth 174 vs 142 (clipped); seg 29.7px tall; music button overlaps tile and row text; "works, 51 of 64" vs tiles "52" and "66" |
| Shklovsky (Provocateur) | OBJECT | numbering and skills panel become furniture; chrome hides content at 390px; duplicate tile |
| Holmes (Inclusion) | OBJECT | 44px floor on seg and TV buttons; clipped label; unglossed "14d"; join-only path; lore "+" glyph unlabelled |
| Mace (Inclusion, measured) | OBJECT (3) | seg 30px vs 44px floor; fixed music control over content; two "music: off" controls on TV. PASS: focus outline, accessible names, tab order, topbar 44px |
| Wölfflin (Apollonian Order) | OBJECT (2) | four counts for one list (52, 52, 51 of 64, 66); mobile chrome fragments. PASS: closed and linear grammar on desktop |

Verified in DOM before recording: the topbar renders `theme: auto` (ds-theme-toggle) AND the crumb renders the auto/light/dark segment (ds-seg-btn x3). Two theme controls on every page.

Correction to the brief (director): the TV stage is not blank. Cairo measured a playing video (static.mp4 at 4.0s). Earlier "blank" note was a capture-timing artifact.

## Move decisions (R0 resolutions)

### M1: remove the duplicate theme segment from the crumb (KEEP-THE-RULE, deletion)
- Depends on: none. Anchors: Stance `The Art of Looking Sideways (Alan Fletcher)`; Rule `Less Is More (Ludwig Mies van der Rohe)` (dotted counterpoint `venturi1 -.-> mies`, "less is a bore", applied as the fence for keeping one control).
- Intent: one theme control per page. Removes the seg that causes the 390px wrap.
- Alternatives rejected: keep the seg and hide the topbar button (topbar button is SDK-shipped, not configurable); restyle the seg (keeps two controls).
- Consequence: light/dark become one cycle button (`theme: auto`) rather than a three-way seg.
- Frontier effect: residual diff must show the topbar button still switches theme.

### M2: hide the crumb status chip below 480px (ADAPT of R0 chrome objection)
- Anchor: Rule `WCAG 2.2 Contrast and Perceivability (W3C)` (dotted "accessibility floor"), Holmes's readable-label objection.
- Intent: chip no longer clipped at 390px; if still clipped after M1, hide.

### M3: music control (ADAPT)
- Hide the fixed `#music-toggle` on #/tv (duplicate with `#tv-music`, Krug/Mace).
- At max-width 900px reserve bottom padding on `.app-main` so the last content is reachable above the fixed pill. Mid-scroll overlay is NOT removed by this; logged as partial.

### M4: counts (ADAPT, one definition)
- Tiles use works only (disciplines excluded, matching the panel): shipping in 14 days (51), works in the catalog (64), archived. The duplicate "on the works list" tile is deleted. Makes "52" and "66" agree with "works, 51 of 64".

### M5: row affordance (ADAPT)
- Replace the bare "+" meta on home and lore rows with the words "open" / "close" (Holmes). Copy stays authentic.

### M6: second route on the community page (ADAPT)
- Add a plain "read the work first" link to #/home beside "walk in — join the discord" (Debord, Holmes: join-only path).

## Deferred or overruled

- Shklovsky: the skills panel repeated on home and org. DEFERRED: AGENTS.md specifies a shared SkillsPanel on both pages, so this is a spec decision for the director, not a design move.
- Shklovsky: mono 01/02/03 numbering as furniture. DEFERRED: numbering marks sequence on lists the visitor scans; revisit after M4 to 6 measured.
- Holmes: jargon ("gm", "jayzee", "witness"). OVERRULED: AGENTS.md requires authentic copy and keeping the jargon; the only gloss applied is the "14d" label, through M4.
- Wölfflin: community panel left edge (x 165) vs hero (x 125). DEFERRED (minor).
- Cairo: "ON AIR NOW" label vs playing static.mp4. DEFERRED: one sample; schedule/strip logic is outside the design run. Needs a sustained sample before judging.
- Wölfflin/Debord: empty right column of the home hero at 1536px. Candidate BREAK for S4 (ambition push). Not taken yet.
- TV controls cramped at 390 ("sound unmute" collision). Reconsider after M2 and M3 are measured.

## Moves applied and measured (post-edit, live Chromium on localhost:8420, no-store)

| Move | Change | Measured after |
|---|---|---|
| M1 theme control | Removed `ThemeToggleSlot()` from every crumb (10 sites) and the helper and `window.__themeToggle`. The topbar `theme: auto` button is the only control | 1 theme control per route at 1536 and 390 (was 2). Button still cycles auto to paper. |
| M2 chip (not applied) | Measured first: the status chip is no longer clipped once the seg is gone | scrollWidth fits at 390 (clipped = false). M2 is not needed; not applied. |
| M3 music | `body:has(#tv-player) #music-toggle {display:none}`; `.app-main` padding-bottom 72px at max-width 900px | TV: only `tv-music` visible (was two). Home at 390: 1 element still under the fixed pill at rest (was tile + row text). At 1536: 3 elements under it at rest. PARTIAL, OPEN. |
| M4 counts | Tiles and panel use works only: 51 shipping in 14 days, 64 works in the catalog, 0 archived; duplicate tile deleted | Tiles read 51 / 64 / 0 and the panel reads "works, 51 of 64". Agreement now holds (was 52, 52, 51 of 64, 66). |
| M5 row affordance | "+" / "-" meta replaced by "open" / "close" on home and lore rows | rowMeta reads "open" on home, org and lore. |
| M6 community route | Added `a.btn` "read the work first" to #/home beside the join button | Present at 1536 and 390. |

Residual check: `node verify.mjs` ALL CHECKS PASSED; `scripts/lint-glyphs.mjs` clean; overflow 0, one header on every route, no page or console errors at 1536 and 390.

Not re-measured in this pass: the topbar `theme: auto` button's own height at 390px (Mace's 30px figure was the removed seg, not the topbar button). The 44px floor for that button is open.

## Run status: INCOMPLETE

- S1 (Frontier has no OPEN items): NOT MET. Open items: M3 partial, TV controls at 390 (Holmes, Shklovsky), home hero empty right column (BREAK candidate), community left-edge alignment, the TV label mismatch (Cairo, one sample).
- S2 (WHOLE round PASS from every required critic): NOT RUN. R1 has not been convened.
- S3 (two consecutive WHOLE rounds with no ADAPT): NOT MET.
- S4 (ambition push, a Breaker escalated and measured): NOT DONE.
- S5 (dotted edges applied or declined): NOT DONE.
- Step 2g (re-measure every figure the artifact displays): PARTIAL. Tile figures re-measured at the final state (51 / 64 / 0). Other numbers on the site (1,300+ in the room, 183-week archive, 66 catalog in the about text) not re-measured.

Resume point: convene WHOLE round R1 (required seats Debord, Krug, Cairo, Holmes, Mace, Shklovsky, Wölfflin) on the current tree, from the Frontier above. Start with M3 (the fixed music control: an actual placement decision, not a CSS nudge) and the TV controls at 390.
