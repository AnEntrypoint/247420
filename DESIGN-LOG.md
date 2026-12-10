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
