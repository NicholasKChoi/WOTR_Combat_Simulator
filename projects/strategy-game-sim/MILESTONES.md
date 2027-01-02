# Strategy Game Simulator: Milestones

## M1: Foundations, plus a working WOTR Monte Carlo simulator

**Outcome:** The WOTR simulator has a design doc reviewers judge against, enforces the game's caps,
reports outcome frequencies over N battles, and is covered by an acceptance harness. The StarCraft
helper is frozen and out of this milestone.

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M1.1 | `docs/combat-simulator.md` states the WOTR combat rules the simulator implements, input bounds, and outcome reporting | code | SGS-001 | done |
| M1.2 | `docs/starcraft-helper.md` (dropped: StarCraft helper frozen) | code | | dropped |
| M1.3 | An acceptance harness drives `/api/fight` over HTTP and the WOTR page and landing page with clicks, runnable by one command | code | SGS-002 | done |
| M1.4 | REPO.md `acceptanceHarness` and `commands.acceptance` point at the harness | ops | human (after SGS-002) | done |
| M1.5 | `/api/fight` accepts only POST, caps an army at 10 units, rejects 0-unit armies, and never returns NaN (S3) | code | SGS-003 | done |
| M1.6 | `/api/fight` runs N independent battles (default 1000, max 100,000) and returns outcome frequencies, round counts, and surviving units; the page shows them (W2) | code | SGS-005 | done |
| M1.7 | The API surface is documented and reviewable: request and response shapes written down and listed in CONTEXT.md Key surfaces | code | SGS-006 + human (CONTEXT Key surfaces) | done |
| M1.8 | StarCraft helper H1/H2 fixes (dropped: StarCraft helper frozen) | code | | dropped |
| M1.9 | Combat applies the published caps: at most 5 combat dice and the leadership-reroll cap, as written in `docs/combat-simulator.md` (W1) | code | SGS-004 | done |
| M1.10 | A unit test runner runs with one npm script (`npm test`), and REPO.md `commands.unit` points at it | code | SGS-007 + human (REPO.md) | done |

### Delivery sequence

1. WOTR design doc (M1.1), acceptance harness (M1.3) and unit test runner (M1.10), in parallel. Then point REPO.md at the harness (M1.4).
2. `/api/fight` input hardening (M1.5).
3. Combat caps (M1.9).
4. Monte Carlo over N battles (M1.6).
5. Follow-up: document the API surface (M1.7).

### Safety and contracts

- The site is deployed on Vercel from `main`. Every PR gets a preview deploy; check it before merging.
- `/api/fight` response shape changes in M1.6. The only consumer is `components/apps/combat-simulator/results.js`.

## M2: AoE4 Build Order Simulator (English)

**Outcome:** A new app simulates an English build order and reports macro timings.

### Exit criteria

Confirmed by the owner 2026-10-30.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M2.1 | `docs/aoe4-build-order.md` defines the model, data sources, per-civ `CivRules` hooks, and outputs | code | SGS-013, SGS-025 | done |
| M2.2 | `data/aoe4-build-order/` holds an English-filtered aoe4world snapshot with its source commit and patch, plus a per-civ overlay whose hand-entered values each carry a source and an "unverified" label (A1) | code | SGS-014 | done |
| M2.3 | `lib/aoe4-build-order/` simulates a build order covering the v1 list in CONTEXT.md, including veterancy upgrades (they occupy the building's queue; units produced afterwards are the upgraded tier); unit tests cover A2 (no negative resources, waits in timings), A3 (determinism), builder scaling 3/(N+2), the gather trip model, a calculator cross-check of effective rates, and an upgrade delaying production and changing the produced tier | code | SGS-027, SGS-030, SGS-031, SGS-032 | done |
| M2.4 | The build-order input is a JSON model with tagged triggers (time = "not before", villager count) plus a line-based paste format that parses into it; unknown trigger kinds and unsupported techs are rejected with clear errors | code | SGS-026, SGS-028, SGS-029 | done |
| M2.5 | At least one prebuilt English build order in `data/aoe4-build-order/builds/` loads in the app | code | SGS-034 | done |
| M2.6 | `pages/apps/aoe4-build-order` graphs units produced (by unit and tier), gather rates, and floating resources over time, and is linked from `pages/index.js` | code | SGS-015, SGS-034 | done |
| M2.7 | If the design adds an API route, it is in `docs/api/openapi.json` and passes the contract check | code | SGS-033 | done |
| M2.8 | Playwright acceptance tests: paste a build order, run it, and see all three graphs | code | SGS-034 | done |
| M2.9 | CONTEXT.md Key surfaces and Design docs row, and INVARIANTS.md AoE4 Paths, updated from proposed to actual | code | manager On-merge | done |
| M2.10 | Precursor: the repo's npm dependencies (next, react, react-dom, typescript, @types/*, bootstrap, vitest, @playwright/test, ajv, classnames) are upgraded to current stable majors, with build, typecheck, unit and acceptance suites green and the WOTR and StarCraft pages unchanged in behavior | code | SGS-012 | done |

## M3: AoE4 build order workbench (finite resources, easier editing)

**Outcome:** Starting resources run out as in the game, and the owner can edit, tune and compare build
orders on the page, for example a spearman/archer opening that transitions to men-at-arms and crossbows.

### Exit criteria

Confirmed by the owner 2026-11-01 (editor shape, tinkering tools, depletion behavior and backlog scope chosen in chat).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M3.1 | Starting gather nodes are finite: sheep, berries, deer, boar, gold and stone have per-start amounts (each hand-entered value carries a source and an "unverified" label, and is overridable in the inputs); farms and wood stay infinite; the result reports when each node ran out | code | SGS-037, SGS-038, SGS-039 | done |
| M3.2 | When a node runs out, its gatherers go idle (they gather nothing until a step moves them) and the result carries a warning naming the node, the time and the idle villager count | code | SGS-038, SGS-045 | done |
| M3.3 | New trigger kinds in both the JSON model and the paste format: a node runs out (`when berry runs out`) and a resource bank reaches an amount (`when wood >= 400`); unknown or malformed forms are rejected with clear errors | code | SGS-039, SGS-040 | done |
| M3.4 | The page has a step table editor: add, delete and reorder steps, with dropdowns limited to the civ's valid actions, buildings, units, techs and gather nodes; it stays in sync with the paste text both ways | code | SGS-040, SGS-046 | done |
| M3.5 | Per-step timeline: each step shows when it started and completed, or what it is waiting on (resources, villagers, population, prerequisite); steps that never start are flagged | code | SGS-042, SGS-047 | done |
| M3.6 | Compare to a pinned run: the owner can pin a run and the charts overlay it, with the difference in key numbers (military resources spent at 10/15/20 min, age-up times, time to 200 population) | code | SGS-043, SGS-048 | done |
| M3.7 | A prebuilt English build that opens spearman + archer and transitions to men-at-arms + crossbow ships in `data/aoe4-build-order/builds/`, loads in the app, and has no step left waiting or not reached; a second prebuilt English build opens into a Castle knight + longbow army (Castle via King's Palace, Feudal blacksmith upgrades after the landmark is paid) and meets the same bar | code | SGS-039, SGS-050, SGS-051 | done |
| M3.8 | Backlog bugs and doc fixes: a build whose `then` is the node it built (e.g. a farm) pays no second walk leg; chart Y-axis label overlap; note messages use ids; the issues list is capped; paste-parser NBSP and pre-`start` line counting; sparse `steps` arrays rejected; multi-tier tech handling in effects/research; and the listed doc wording fixes in docs/aoe4-build-order.md and design/M2.md | code | SGS-036, SGS-038, SGS-041, SGS-052, SGS-053 | done |
| M3.9 | `docs/aoe4-build-order.md` and `docs/api/openapi.json` cover the new inputs, triggers, warnings, step timeline and chart markers, and pass the contract check; the docs state plainly that unit combat stats are not modeled (blacksmith and other combat upgrades cost resources and queue time, and mark the charts, but change no unit stats); Playwright tests edit a step in the table, run it, see a depletion warning and the step timeline, and pin and compare a run | code | SGS-054, SGS-055 | done |
| M3.10 | Every chart marks when each research completed and each age was reached, as a labeled vertical marker at that time (e.g. `veteran-longbowmen` 14:30, `Castle` 13:24). Markers are colored by kind, with a legend: age-up; economy (the tech has the `economic_upgrade` class); unit tier (a unit upgrade such as `veteran-longbowmen`); blacksmith (researched at the blacksmith); other. Colors are distinct from the series colors and readable in light and dark themes. Combat effects are not shown | code | SGS-044, SGS-049 | done |
| M3.11 | A build can name more than one gold deposit (numbered, e.g. a second gold mine), each with its own starting amount (4000 by default); villagers can be sent to a specific deposit, and the shipped builds move their gold villagers to a new deposit when one runs out instead of idling | code | SGS-037, SGS-038, SGS-039, SGS-040, SGS-050, SGS-051 | done |
| M3.12 | Every result message has a severity (info, warning or error); warnings show in their own list, and info messages are collapsed by default behind a toggle | code | SGS-037, SGS-041, SGS-042, SGS-045 | done |
| M3.13 | The AoE4 engine's cost, payment and tolerance logic lives in one shared module used by simulate, research and houses, shared test helpers replace the copied ones, and a jscpd duplication check runs as part of lint and passes on main | code | SGS-035 | done |

## M4: AoE4 build order workbench polish (results first, schema validation, veterancy)

**Outcome:** The page puts results first and is easy to use on any screen; builds are validated by one
shared schema; veterancy upgrades convert units already on the field; auto-houses no longer stall a build.

### Exit criteria

Confirmed by the owner 2026-11-02 (from the Castle build walkthrough and the UI/UX review in chat; the
small code-cleanup backlog bullets stay in the backlog).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M4.1 | One shared zod schema defines the build; the front end converts the pasted text into a schema-checked build before POSTing and the API validates requests with the same schema; the hand-rolled validator is removed and its tests shrink to the text-to-build conversion; the rules and aoe4world data files are checked by a schema instead of per-field assertions | code | SGS-056, 057, 075, 058, 059, 060, 061 | done |
| M4.2 | Completing a unit-tier upgrade (e.g. Veteran Longbowmen) converts the lower-tier units already on the field to the upper tier; the design states how `unitsProduced` and the Units chart show it; docs, OpenAPI, acceptance specs and the build READMEs match | code | SGS-062 | done |
| M4.3 | When the only reaction `build house` step can never fire (so auto-houses stay off), the simulate response carries a warning that no house will ever be built; the gate semantics stay | code | SGS-063 | done |
| M4.4 | Auto-house planning counts supply from a building under construction only if it finishes within the house lead time, so the knight + longbow build no longer sits at 40 population with the King's Palace under construction | code | SGS-064 | done |
| M4.5 | A late explicit `build house` step no longer lets a build stall at the population cap silently: either auto-houses cover the gap or the result warns (the design chooses) | code | SGS-063 | done |
| M4.6 | The knight + longbow build leaves no villager idle through 1800 s (sheep gatherers move when sheep run out); its README and tests check the full 1800 s | code | SGS-065 | done |
| M4.7 | Results first: results are reachable right after a run (tabs or side-by-side, scroll to results on Run, Run stays on screen); text and table are one view with a toggle, not both at once; the text box auto-sizes and shows line numbers | code | SGS-066 | done |
| M4.8 | Errors and notes: a paste or validation error shows inline under the text box, highlights its line, and suggests a near match ("did you mean knight?"); info notes such as gold run-outs show in a collapsed list instead of being dropped | code | SGS-067 | done |
| M4.9 | Step table polish: readable labels (no raw `walkSeconds`/ids), optional fields tucked away, compact reorder and delete controls, the `start ->` line as an editable row | code | SGS-068 | done |
| M4.10 | Timeline and compare polish: one "Blocked by" column replaces "Waited on"/"Stuck on" with long waits highlighted; unfinished steps say "ongoing"; compare deltas show direction, colour and units; rows empty in both runs are hidden | code | SGS-069 | done |
| M4.11 | Chart legends and markers: series and marker legends are labelled and visually separate; pinned series are dashed and grouped with their resource or unit; marker labels do not overlap; the `chart-marker-legend*` test ids stay | code | SGS-070 | done |
| M4.12 | Pin and compare: results show as stale when the build or duration changes after a run; the pin names its build and duration; Pin is disabled when the current run is already pinned; the pin survives a page reload; the pinned run's age-up markers show dashed; a key number past the shorter run's duration says why it is blank | code | SGS-069, 070, 071, 072 | done |
| M4.13 | Mobile: at 390 px wide the page has no horizontal scroll; steps render as cards and wide tables scroll inside their own box | code | SGS-073 | done |
| M4.14 | `docs/aoe4-build-order.md` and `docs/api/openapi.json` cover the changes and pass the contract check; Playwright covers the new layout, the inline error, the info list, pin persistence and the 390 px width | code | SGS-074 | done |

## M5: AoE4 workbench follow-ups (delivered as backlog tickets)

**Outcome:** Shipped. The owner chose the scope in the 2026-11-02 plan, and it was delivered as backlog
tickets on 2026-11-02 and 2026-11-03 instead of through `milestone M5`, so no exit criteria were ever
confirmed. Closed by the owner on 2026-11-05 as delivered.

| scope | covered by | status |
|-------|------------|--------|
| Timeline beside the charts, gathered resources chart, timeline in time order coloured by step type | SGS-076, SGS-077, SGS-078 | done |
| Docs and prebuilt build entries state behavior and choices, not measured values | SGS-079, SGS-093 | done |
| Post-M4 UX fixes | SGS-083, SGS-085, SGS-086, SGS-087, SGS-088 | done |
| Flaky acceptance specs and test hygiene | SGS-082, SGS-092 | done |
| One villager per farm, with the prebuilt builds re-timed | SGS-080, SGS-081 | done |
| Engine code cleanups and guards | SGS-089, SGS-091 (SGS-090 discarded) | done |
| Also shipped: per-villager gather rates, deer pack 2450 food | SGS-084, SGS-094 | done |

## M6: AoE4 workbench re-runs on edit, and builds are saved and opened by link

**Outcome:** The page re-runs the simulation as the build is edited, with results beside the editor, and a build
can be saved on the server and opened by link, so an agent can hand the owner a link to the charts instead of
screenshots.

### Exit criteria

Confirmed by the owner 2026-11-05. Owner decisions: the Run button is removed; while the text is invalid the charts
keep the last good run, dimmed.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M6.1 | Re-run on edit: each edit to the text, the step table or the duration restarts a debounce of about 500 ms; when it fires the page POSTs to simulate only if the text converts cleanly and the duration is valid, skips a request equal to the last one, aborts an in-flight request when a newer one starts, and ignores a response that lands after a newer one | code | SGS-100, SGS-102 | done |
| M6.2 | Layout: at desktop widths the editor is on the left and the charts on the right; under a breakpoint the page keeps the stacked tabs and still fits 390 px | code | SGS-104 | done |
| M6.3 | What re-running obsoletes is gone: the Run button is removed, nothing scrolls the page while typing, the stale indicator is reworked, and while the text is invalid the charts keep the last good run, dimmed, with its issues shown inline | code | SGS-102 | done |
| M6.4 | `POST /api/aoe4-build-order/builds` validates a build with the shared zod schema and stores it immutably under a short id; `GET .../builds/<id>` returns it; builds have a size cap and saves a rate limit; both routes are in `docs/api/openapi.json` and pass the contract check | code | SGS-099, SGS-101, SGS-103 | done |
| M6.5 | The page has a Save button that gives a copyable link; opening `?b=<id>` loads that build and runs it; an unknown id shows a clear error | code | SGS-105 | done |
| M6.6 | Storage sits behind one interface with a local stand-in as the default; the Blob adapter is used only when `BUILDS_STORE_ID` is set; keys are prefixed by `VERCEL_ENV`; a package.json override pins the nested zod so `npm audit` no longer reports the zod advisory | code | SGS-099, SGS-101 | done |
| M6.7 | `npm run smoke:preview -- <url>` saves a build to a deployment, reads it back, opens its link and deletes it | code | SGS-106 | done |
| M6.8 | The owner runs M6.7 on the M6 PR's preview deployment before merge | evidence | owner smoke run on SGS-106 preview | done (owner, 2026-11-09: save, read back, open PASS on #115 preview; delete 204 but re-read hit cache; owner waived) |
| M6.9 | `docs/aoe4-build-order.md` covers re-run on edit, save and open by link, and how an agent saves a build and prints its link; Playwright covers re-run on edit, the split layout, and save then open by link against the local stand-in; specs that clicked Run are rewritten | code | SGS-102, SGS-104, SGS-105, SGS-106 | done |

## M7: The build order is the step timeline

**Outcome:** After a run, the build order itself shows what happened to each step (kind colour, when it
started and finished, how long it waited and on what), so the separate step timeline in Results goes away
and the charts get the horizontal room back.

### Exit criteria

Set by the owner 2026-11-09 in chat. Owner decisions: the separate step timeline is dropped (it crowds the
screen horizontally); the Text tab is the most compact view of a build, so the Text tab gets the highlighting
(board Q20, 2026-11-10); design approved including charts dimming during the debounce (Q21); narrow screens are not a requirement for
this milestone (M4.13 and M6.2's 390 px clause are waived for the new UI).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M7.1 | After a run, each step-table row shows its timeline kind colour (age-up, research, military, villager, building, economy, other) and its started and finished times; a step that was never reached or is still waiting is marked as such | code | SGS-107, SGS-108 | done |
| M7.2 | Each row carries what the timeline showed: waited time, the Blocked by reasons, and the flagged and long-wait (60 s or more) highlights | code | SGS-107, SGS-108 | done |
| M7.3 | Hovering or focusing a row shades that step's span on every chart, as the timeline rows did | code | SGS-109 | done |
| M7.4 | While the results are stale (an edit since the last run, or invalid text) the row annotations dim with the charts and never show times from a different build | code | SGS-107, SGS-108 | done |
| M7.5 | The separate step timeline is removed from Results, and the charts use the freed width | code | SGS-109 | done |
| M7.6 | Compact view: the Text tab's line gutter shows each step line's kind colour and started and finished times, with waited and Blocked by on hover, dimmed when stale, and hovering or putting the caret on a line shades that step on the charts | code | SGS-110 | done |
| M7.7 | `docs/aoe4-build-order.md` describes the annotated build order instead of the step timeline; Playwright covers the colours and times, the hover shading, the stale dimming, the compact view, and the timeline's absence; specs that drove the timeline are rewritten; no 390 px check is added for the new UI | code | SGS-108, SGS-109, SGS-110 | done |
| M7.8 | Explicit `build house` steps no longer freeze production: auto-houses are not held off for the whole build by the last explicit house step (owner added from the backlog, Q22); the rule is documented and the build 259 case has a test | code | SGS-111 | done |

## M8: AoE4 workbench: iterate on builds, tidy results, and pay down debt

**Outcome:** A user can take any build as a starting point, edit it, and keep their versions without losing
work. The results column is easier to read and arrange. The correctness bugs and weak tests reported during
M6 and M7 are fixed.

### Exit criteria

Proposed 2026-11-10 from the owner's scope pick (Q35 C: UI asks + correctness bugs + test/cleanup debt, plus the
start-from-a-build workflow and collapsible charts). Confirmed by the owner 2026-11-11 (Q36: approved as drafted).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M8.1 | Start from a build and iterate: the select no longer frames builds as "prebuilt" (shipped builds are read-only templates beside the user's own builds); once the text diverges from the selected build the page shows it (e.g. `<name> (edited)`); choosing another build or reloading never silently discards edits (confirm, or keep a draft); a user can start a named copy from any build, save versions of it, and reopen them from a "my builds" list; the save model follows the owner's decision on immutable links vs editable named builds | code | SGS-119..125 | done |
| M8.2 | Each results chart can be collapsed (title only) and moved up or down, by mouse and keyboard; collapsed state and order persist per browser and fall back cleanly when storage is unavailable; row-hover shading and pinned runs still work on expanded charts | code | SGS-114 | done |
| M8.3 | Split layout: the build order column and the results column scroll separately inside a viewport-height area below the run bar, so hovering any step row shades charts that are on screen; the page's heading sizes are consistent | code | SGS-115 | done |
| M8.4 | With a run pinned, the chart legend explains pinned once (solid = current, dashed = pinned) and lists each series once with its colour; the per-series hide toggle still hides both lines | code | SGS-113 | done |
| M8.5 | Step-table readability: the run cell labels its started, finished and waited times; a still-waiting step does not show `Waited 0:00`; kind badges do not wrap mid-word and table selects do not truncate names like "Capital Town Center" at 1280 px; the kind-colour border shows (or the doc stops claiming it) under 768 px; after a programmatic fill the text editor scrolls back to the start of the line | code | SGS-116 | done |
| M8.6 | Correctness bugs: the `?b=` load keeps other query keys and stops writing a ref during render; builds routes fail closed when `VERCEL` is set but `VERCEL_ENV` is not; an id-generation failure maps to 500; a refused save does not write the rate-limit counter; Playwright's web server blanks `BUILDS_STORE_ID` and `VERCEL_ENV`; `sendReply` type-checks response bodies; the knight-longbow README text matches the build | code | SGS-112, SGS-117, SGS-123, SGS-124 | done |
| M8.7 | Test debt: each backlog test that cannot fail (auto-run equal-input history, build-store blob-import check, saved-build loader abort, step-annotations identity branch, step-annotation CSS-module tones via a vitest `css` setting, the acceptance specs for duration-error, open-rows, aria-describedby and same-build dimming, the house-gate always-true assertion) is made to fail when its code is broken; acceptance specs use `CHART_IDS` and share one hold-simulate helper; the SGS-103 route test gaps are closed | code | SGS-112, SGS-117, SGS-118 | done |
| M8.8 | Cleanup debt: issue capping and the rate-limit counter step each live in one helper; `settledFields` and `recordingTarget` are reused, not repeated; the blob-store comment, ARCHITECTURE wording, docs list grammar and spec import order from the backlog are fixed; design/M6.md's smoke notes match the shipped smoke script | code | SGS-112, SGS-117, SGS-118 | done |
| M8.9 | `docs/aoe4-build-order.md` describes the build workflow, chart controls and scrolling layout; Playwright covers edit-diverged marking, not losing edits, start-a-copy and reopen from my builds, collapse and reorder with persistence, and separate column scrolling | code | SGS-114, SGS-115, SGS-124, SGS-125 | done |

Left in the backlog: the AoE4 data freshness CI job, the provisional gather rates, the English economy and
Blacksmith gaps, the acceptance coverage removed by SGS-098, the 360x760 small-screen flake, and the SGS-106
smoke-script hardening notes.

## M9: AoE4 workbench: version saves work in production, and the results column is easier to use

**Outcome:** "Save a new version" works on the deployed site (SGS-127). Saving gives visible feedback and
the save controls sit compactly. The results charts use common controls (drag handle, caret), show pinned
runs with one clear legend entry and no tooltip clutter, offer the owner's requested alternative views, and
label markers by the hovered legend kind. The text editor stays readable on narrow screens.

### Exit criteria

Drafted 2026-11-11 from SGS-127 and the owner's 2026-11-11 backlog requests; approved by the owner 2026-11-11 (Q55), with M9.10-M9.13 added from the backlog (Q56: all leftover items except the data freshness CI job).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M9.1 | Version saves work against Vercel Blob: compare-and-swap reads the blob uncompressed so its etag is strong, takes etag and body from the same response, and rejects a weak etag as storage-unavailable (503, logged) instead of 412; the two 412 sources (stale If-Match revision, Blob `conflict`) log distinctly; the debug branch `debug/named-build-412-diagnostics` is deleted | code | SGS-127 | done |
| M9.2 | Owner verifies on the PR preview and then production: save a build, Save as copy, edit, Save a new version succeeds and a reload shows revision 2 | evidence | | done |
| M9.3 | Save feedback and layout: after a save or new version, a short "Saved" status (live region) shows next to the save buttons at 1280x800 and 390x844; at 1280 wide the save buttons and link share one row instead of three | code | SGS-132 | done |
| M9.4 | Chart controls: each chart header uses a drag handle to reorder and a caret to collapse/expand, replacing the text buttons; keyboard reorder on the focused handle, accessible labels and `aria-expanded` kept; order and collapsed state still persist per browser; the key-results panel (`ComparePanel`) collapses with the same caret and persists its state | code | SGS-134, SGS-135 | done |
| M9.5 | Pinned runs read cleanly: the hover tooltip lists only the current run's values; one generic legend entry says dashed = pinned build for both lines and markers, replacing the separate pinned-line key and "Age-up (pinned)" entry | code | SGS-138 | done |
| M9.6 | Chart views: the Gather rates toggle switches to villagers assigned per resource over time (from `SimulationResult.gatherers`) instead of per-villager rate; the Units produced chart gains a toggle to production buildings over time, one series per building type, emitted by the simulator | code | SGS-136, SGS-137 | done |
| M9.7 | Marker labels: hovering or keyboard-focusing a marker legend kind labels that kind's markers along the chart top (same stacking and widths), reverting to age-ups on leave/blur; legend items are focusable with an accessible name | code | SGS-139 | done |
| M9.8 | Editor readability: at 390 px wide the build text column shows at least half the editor width, and at 1280x800 typical lines are not clipped (narrower time columns, hidden finish time on narrow screens, or a toggle) | code | SGS-140 | done |
| M9.9 | `docs/aoe4-build-order.md` and `ARCHITECTURE.md` describe the changes; Playwright covers saved status, drag/caret controls with persistence, pinned tooltip/legend, the two new chart views, marker-label hover, and the split-layout Tab order; `.jscpd.json` scans `acceptance/` and its findings are fixed | code | SGS-128, SGS-141 | done |
| M9.10 | Save-path correctness on the Blob/named-build seam: `put` with `allowOverwrite`+`ifMatch` on a missing key is verified against a real Blob store and the store's missing-key rule matches it; a Blob outage no longer multiplies SDK retries by the compare-and-swap attempts, and a lost response to a landed conditional `put` is not reported as `conflict`; `readMyBuilds` no longer wipes every stored edit secret when the stored value fails to parse; `design/M8.md` text fixes (`ReplyTarget.end(chunk?)`, Escape focus target) applied | code | SGS-130, SGS-131 | done |
| M9.11 | Test-helper dedupe and a guard: the duplicated fake `Storage` and `stubFetch`/`json` helpers move to the shared test helpers and `ARCHITECTURE.md` lists them; the duplication linter (`.jscpd.json`, `npm run lint:dup`) is configured so repeated code in test helpers and test files fails lint (owner, Q56) | code | SGS-128 | done |
| M9.12 | Split-scroll layout: clearing `duration-error` at 1280x800 scrolled to the end no longer jumps scrollY (scroll anchoring); the sticky run bar no longer covers about half of a 1280x720 viewport when the copy form, link and storage warning are open | code | SGS-133 | done |
| M9.13 | `tsconfig.json` has `strict: true` and the codebase type-checks under it | code | SGS-129 | done |

## M10: AoE4 build order is a desktop page (mobile support removed)

**Outcome:** The AoE4 build-order page targets desktop screens only. The narrow and phone layouts, their
CSS breakpoints and container queries, the split-layout switch, and the acceptance specs that hold them
up are removed, so later work (M11's chart changes first) builds and tests one layout. Phone visitors get
one defined behavior instead of a maintained mobile layout.

### Exit criteria

Drafted 2026-11-16 from the owner's backlog item (Q101: "Remove mobile support, it should be its own milestone") and the owner's Q108 answer (mobile removal before the chart work).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M10.1 | One desktop layout: the AoE4 build-order page renders a single layout at and above a minimum supported width the design sets; the narrow-only code is gone (the `max-width: 767.98px` media queries and `build-editor` `width < 768px` container queries in `workbench.module.css`, `step-table.module.css` and `step-annotation.module.css`, the step-row card layout, and `use-split-layout.ts` with `WORKBENCH_SPLIT_QUERY` when the design makes the split unconditional) | code | SGS-184 | done |
| M10.2 | Below the minimum width: the page shows the desktop layout with one defined behavior the design picks with the owner (the page scrolls sideways, or a notice says the page needs a wider screen), and nothing on the page breaks or overlaps at 390 px | code | SGS-184 | done |
| M10.3 | Tests follow: the narrow and small-screen acceptance specs (`aoe4-narrow-layout`, `aoe4-small-screen`, and the 390 px / under-768 cases in `aoe4-editor-width`, `aoe4-split-layout`, `aoe4-step-annotations`, `aoe4-marker-labels`, `aoe4-my-builds`, `aoe4-save-open`, `aoe4-save-status`, `aoe4-auto-run`) are deleted or rewritten for the desktop layout, plus one spec for the M10.2 behavior; unit tests of removed code go with it; `npm run lint:dup` stays clean | code | SGS-184 | done |
| M10.4 | `docs/aoe4-build-order*.md` and `ARCHITECTURE.md` drop the narrow-layout rules and state the supported widths and the M10.2 behavior | code | SGS-185 | done |
| M10.5 | Owner checks the page on the PR preview and then production at a desktop width and on a phone | evidence | | done |

## M11: AoE4 workbench: readable results charts and clear step waits

**Outcome:** The results charts are easier to read and explore: each time chart can be zoomed into a
window of game time, the Units produced chart shows one line per unit line with its veterancy upgrades
marked, markers are controlled in one place for every chart, and the chart rows sit in a real table. A
waiting step names exactly what it waited for, and one "How this page works" modal replaces the
explanations scattered around the page.

### Exit criteria

Drafted 2026-11-16 as M10 (Q108); the owner chose mobile removal first, so this moves to M11 as a draft and is confirmed again when M11 starts. Left for later milestones: sim accuracy, gather rates and patch tracking, step repeat, research occupying its building, rename a saved build, English tech gaps, spread of outcomes.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M11.1 | Time window: on every results chart with a game-time x axis, drag-selecting a range zooms that chart to it, the zoomed chart pans along game time, and a reset control returns it to the full game; each chart zooms on its own, and a page reload shows every chart at the full game (not persisted); the reset control is keyboard reachable with an accessible name | code | SGS-196, SGS-197 | done |
| M11.2 | Unit lines: the Units produced chart draws one series per unit line, every tier of the line (e.g. all spearman tiers) in one color, and marks each veterancy/tier upgrade of that line (the `upgradeTargets` upgrades) with a dot or vertical marker at the upgrade's finish time, for every unit line with tier upgrades | code | SGS-191, SGS-198 | done |
| M11.3 | One marker control: chart markers are defined in one place for all charts; clicking a marker kind in the shared control shows or hides its vertical lines on every chart at once | code | SGS-195 | done |
| M11.4 | Chart rows as a real table: the results chart rows render as a table (semantic rows and cells) so collapsed rows line up cleanly; drag reorder, caret collapse and their persistence keep working | code | SGS-194 | done |
| M11.5 | Specific wait reasons: the simulator reports what a waiting step waited on (the missing prerequisite by name, the resource and amount short, or the busy or missing building), and the step annotation shows it, e.g. "waiting for Castle Age (The White Tower)", "waiting for 50 gold", "waiting for a free Archery Range"; the generic categories stay in the API result | code | SGS-189, SGS-190, SGS-192, SGS-193 | done |
| M11.6 | Help modal: a help button on the AoE4 page opens one "How this page works" modal that explains the page, including the step-kind legend and what the yellow step tint means; the inline legends and hints it absorbs are removed from the page | code | SGS-199 | done |
| M11.7 | `docs/aoe4-build-order*.md`, `ARCHITECTURE.md` and `docs/api/openapi.json` describe the changes; Playwright covers zoom and reset, unit-line series and upgrade markers, the shared marker control, the table layout with reorder/collapse, a specific wait reason, and the help modal | code | SGS-200 | done |
| M11.8 | Owner checks the changes on the PR previews and then production | evidence | | done |

## M12: AoE4 build editing: repeat a step, rename a saved build

**Outcome:** Entering and managing builds takes fewer clicks: one step can repeat its action a set number
of times instead of nine identical steps, and a saved build can be renamed in place without making a copy.

### Exit criteria

Drafted 2026-11-18 from the two owner feature requests of 2026-11-13 (BACKLOG); confirmed by the owner when M12 starts. Left for later milestones: sim accuracy and gather rates, patch tracking, English tech gaps, spread of outcomes.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M12.1 | Repeat a step: a step can carry a repeat count (e.g. "build Farm from wood x9"); the build text format, the editor and the API accept it, and the simulator runs it as that many copies of the step, each timed and annotated like a separate step | code | SGS-208, SGS-210, SGS-211 | done |
| M12.2 | Rename a saved build: the My builds library renames a named build in place (no copy); the new name shows everywhere the build is listed, existing links to it keep working, and a stale or conflicting save is reported, not lost | code | SGS-209, SGS-212 | done |
| M12.3 | `docs/aoe4-build-order*.md`, `ARCHITECTURE.md` and `docs/api/openapi.json` describe the changes; Playwright covers entering a repeated step and its result, and renaming a saved build with its link still opening | code | SGS-208, SGS-209, SGS-210, SGS-211, SGS-212 | done |
| M12.4 | Owner checks the changes on the PR previews and then production | evidence | | done |

### Delivery sequence

1. Repeat step: format and schema, simulator expansion, editor control.
2. Rename saved build (independent of 1).
3. Docs and acceptance specs.

### Safety and contracts

Repeat touches the build schema and the simulator's step offering (critical path `simulate.ts`): existing
builds and saved links must keep parsing and simulating to the same result. Rename touches the Blob
named-build seam (`named-builds-routes.ts`): keep the compare-and-swap save rules and edit-secret handling.

## M13: AoE4 population past the 200 cap: production continues, and the charts mark when 200 was reached

**Outcome:** Production is no longer blocked at 200 population, because real games keep producing as units die in combat and the simulator has no combat losses. The population chart marks the instant 200 was first reached, so the cap stays visible.

### Exit criteria

Drafted 2026-11-23 from the BACKLOG item "let population go past the 200 cap" (owner via session, 2026-11-21); confirmed by the owner when M13 starts. Left for later milestones: overlay import/export (held, Q152), sim accuracy and gather rates, patch tracking, English tech gaps, spread of outcomes.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M13.1 | The simulator no longer stops production at `data.base.maxPopCap` (200): units and houses past 200 follow the rule the design settles on, and builds that never reach 200 simulate to the same result as before | code | SGS-215 | done |
| M13.2 | The first instant population reaches 200 is still recorded as `populationCapReachedAt`, and the population chart marks it (a marker or line) and the results text still says when 200 was reached | code | SGS-216, 217 | done |
| M13.3 | `docs/aoe4-build-order*.md`, `ARCHITECTURE.md` and `docs/api/openapi.json` describe the changes; unit tests cover a build that crosses 200, and Playwright covers the chart marker | code | SGS-215, 216, 217 | done |
| M13.4 | Owner checks the changes on the PR previews and then production | evidence | | done |

### Delivery sequence

1. Settle the rule for supply and houses past 200 (design).
2. Simulator and house planning change.
3. Chart marker and results text.
4. Docs and acceptance specs.

### Safety and contracts

Touches simulation rules (`simulate.ts`, `houses.ts`; critical path, high risk): builds that stay under 200 and saved links must keep the same results. `SIM_INPUT_BOUNDS` in `schema.ts` are request-size caps, not the pop cap, and stay.

## M14: AoE4 build sets: save 1-3 builds together, open them by link, compare them side by side

**Outcome:** A user saves a named set of 1-3 related builds, opens it by link on any device, and sees the builds' results compared side by side. Set compare replaces the single pin-vs-current compare (owner, 2026-11-25).

### Exit criteria

Drafted 2026-11-30 from the BACKLOG item "save a named combination (set) of 1-3 related builds" (owner via session, 2026-11-25, with its owner decisions: sets are server-backed and shareable by link; the pin compare is removed with no migration); confirmed by the owner 2026-12-01 (chat). Left for later milestones: sim accuracy and gather rates, patch tracking, English tech gaps, spread of outcomes, overlay import/export (held, Q152).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M14.1 | A set of 1-3 builds can be saved with a name, server-backed like named builds: it gets a link that opens it in any browser, the creator can rename it and change its members, and it is listed in the build select; set size and request size are bounded (S3/H1) | code | SGS-221, 224, 225, 226 | done |
| M14.2 | Opening a set (by link or from the list) runs every member and shows them compared side by side: the compare table and the results charts show up to 3 runs, each with its own series styling and legend entry | code | SGS-222, 223, 225, 227, 228, 229, 230 | done |
| M14.3 | The single pin-vs-current compare is removed (pin control, pinned chart series, pin storage), with no migration of an existing pin | code | SGS-223, 227 | done |
| M14.4 | `docs/aoe4-build-order*.md`, `ARCHITECTURE.md` and `docs/api/openapi.json` describe the changes; unit tests cover set storage, the set API and the N-run compare; Playwright covers saving a set, opening its link, and the side-by-side compare | code | SGS-221, 223, 225, 226, 227, 228, 229, 230 | done |
| M14.5 | Owner checks the changes on the PR previews and then production | evidence | | done |

### Delivery sequence

1. Design: set storage and API, link form, stale-member handling, the N-run compare model and its visuals.
2. Set storage and API.
3. Set save / open / rename UI.
4. N-run compare (table, charts, legend) and pin removal.
5. Docs and acceptance specs.

### Safety and contracts

Adds a server-backed record and API next to named builds: bound set size and payload (S3/H1), keep the edit-secret model, and validate before storing. Existing named builds, `?n=` / `?b=` links and simulation results must not change.

## M15: AoE4 on patch 17.1, with the game patch shown and tracked on every result and saved build

**Outcome:** The simulator runs on patch 17.1.12388 data, so the data freshness check on main is green again. Every result, saved build and saved set shows the patch it was simulated on, and a build or set saved on an older patch is flagged when opened, so a patch change no longer silently changes what a saved build means.

### Exit criteria

Drafted 2026-12-14 from the BACKLOG items "show and track the game patch on every result and saved build" (with its Q166 signal: the freshness workflow is red on main, upstream 17.1.12388) and the 17.1 refresh findings (reports/chore-aoe4-data-refresh-ticket-1.md). Owner decisions (chat, 2026-12-14): M15 takes patch adoption plus tracking ahead of accuracy; 17.1 adds no cost key to English entries (oliveoil is Byzantine only), so M15.2 is a guard against unknown cost keys, not an exclusion rule; `?b=` saved builds record the patch too; a save with no recorded patch shows no notice. Criteria confirmed by the owner 2026-12-14 (chat). Left for later milestones: sim accuracy and gather rates, English tech gaps, spread of outcomes, overlay import/export (held, Q152).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M15.1 | The English snapshot is refreshed to patch 17.1.12388 (`source.patch`, `source.patchSource`), the `AoE4 data freshness` workflow passes on main, every `rules/english.json` id still resolves, and each prebuilt build still meets its builds.test.ts bars, and the README states the patch (17.1 changes no field the English simulation reads, so timings are expected unchanged) | code | SGS-240 | done |
| M15.2 | A cost key outside `food`, `wood`, `gold`, `stone`, `total`, `popcap`, `time` in the English snapshot is never silently dropped: the snapshot data test and `refresh-snapshot.mjs` fail on one, naming the entry and key (17.1 has none for English; no variant-exclusion rule is built) | code | SGS-239 | done |
| M15.3 | Every result (single build and set) shows the game patch its data comes from, and every saved build (`?b=`), named build and set records the patch it was saved on | code | SGS-241, 242 | done |
| M15.4 | Opening a saved build or set (by link or from the select) whose recorded patch differs from the current data shows that it was saved on an older patch and is simulated on the current one; existing saves with no recorded patch keep opening | code | SGS-241, 242 | done |
| M15.5 | `docs/aoe4-build-order*.md`, `ARCHITECTURE.md`, `data/aoe4-build-order/README.md` and `docs/api/openapi.json` describe the changes; unit tests cover the cost-key guard and the recorded patch; Playwright covers the patch shown on results and the older-patch notice | code | SGS-239, 240, 241, 242 | done |
| M15.6 | Owner checks the changes on the PR previews and then production | evidence | | done |

### Delivery sequence

1. Design: unknown-cost-key guard, where the patch is recorded on named builds and sets (API and storage), the older-patch notice, how the refresh retunes prebuilt builds.
2. Snapshot refresh to 17.1 with the cost-key guard.
3. Patch recorded on saves and shown on results.
4. Older-patch notice.
5. Docs and acceptance specs.

### Safety and contracts

The refresh changes what the simulator computes (data the engine reads; high risk) and the `effects.ts` drift guard must stay strict. Recording the patch extends the named-build and set records and API: keep the S3/H1 bounds and the edit-secret model, validate before storing, and existing saves, `?n=` / `?b=` / set links must keep opening.

## M16: AoE4 build search: find the best villager split for a build template

**Outcome:** The owner can name the numbers in a build that should vary (villagers on food, wood before the farm batch, first barracks time, and so on) and get back the best build by a stated score, without hand-writing a throwaway script each time. It runs as a repo command; the build-order page search is M17.

### Exit criteria

Drafted 2026-12-15 from an owner chat session that hand-built the search three times to compare English 1TC and 2TC spearman + longbowman builds. Findings and the reasons the hand-built search was not committed are in reports/build-search-findings-2026-12-15.md. Confirmed by the owner 2026-12-15, with the page search split to M17. Depends on SGS-243 (1000-step limit). Left for later: searching unit mix or civ choice, multi-objective (Pareto) output, server-side search.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M16.1 | A search template is data: build paste text with named holes (e.g. `at {F} vils rally capital-town-center -> gold`), a value list or range for each hole, and constraints (latest age-up time per age; no step left waiting, or named steps allowed to skip). An invalid template is rejected, naming the hole or line | code | SGS-247 | done |
| M16.2 | The score counts every resource: military (or a chosen category) spent at chosen times, minus a weight times average float of food, wood, gold and stone over a chosen window; the result reports each term, so a resource mined and never used is visible | code | SGS-248 | done |
| M16.3 | A conditional move whose source node has run out no longer stalls the build forever: the paste grammar has an opt-in way to mark a step skip-if-impossible (owner 2026-12-15); builds without it simulate as before, so good candidates are not rejected for a dead rebalance step | code | SGS-246 | done |
| M16.4 | The optimizer beats one-hole-at-a-time descent: it varies holes together (restarts, pairwise or random/evolutionary moves) within a stated simulation budget, is deterministic for a seed, and on the two reference templates finds a score at least as good as the hand search in reports/build-search-findings-2026-12-15.md | code | SGS-248, SGS-250 | done |
| M16.5 | `npm run build-search -- <template>` runs a search from the repo, prints the per-candidate log and the best build as paste text, and can save the best build as a named build; the English 1TC Council Hall (aoeivbuilds 259) and 2TC Abbey (macromindgg) templates ship as examples | code | SGS-249, SGS-250 | done |
| M16.6 | The two example results are checked against their guides: 1TC Feudal by 4:40, 2TC TC2 placement and Feudal within a stated tolerance of the guide, and stone mined for TC2 not beyond its cost | code | SGS-250 | done |
| M16.7 | `docs/aoe4-build-order*.md` and `ARCHITECTURE.md` describe templates, scoring and the runner; unit tests cover template parsing, scoring, skip steps and the optimizer | code | SGS-246, SGS-247, SGS-248, SGS-249 | done |
| M16.8 | Owner checks the changes on the PR previews and then production | evidence | owner | done |

### Delivery sequence

1. Design: template format, score definition, skip semantics for dead steps, optimizer and budget.
2. Skip semantics in the grammar and simulator (M16.3).
3. Search core and repo command with the two example templates (M16.1, M16.2, M16.4, M16.5, M16.6).
4. Docs and unit tests (M16.7).

### Safety and contracts

M16.3 changes the paste grammar and `simulate.ts` step handling (critical path): existing builds and saved links must parse and simulate to the same result. The search core must reuse `textToBuildOrder` and `simulateBuildOrder` unchanged and stay browser-safe; each search run must stay inside SIM_INPUT_BOUNDS and the search caps total runs.

## M17: AoE4 build search on the build-order page

**Outcome:** The owner runs the M16 build search from the build-order page instead of the repo command. Split from M16 by the owner on 2026-12-15.

### Exit criteria

Confirmed by the owner 2026-12-18. Depends on M16's search core.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M17.1 | The build-order page can run a search on the current build: mark holes and ranges, pick the score, run it in a Web Worker without blocking the page, see a live best-so-far table, and apply the best build or add it to a set | code | SGS-253, SGS-254, SGS-255, SGS-256 | done |
| M17.2 | `docs/aoe4-build-order-ui.md` describes the page search; Playwright covers a page search and applying its result | code | SGS-256 | done |
| M17.3 | Owner checks the changes on the PR previews and then production | evidence | owner | done |

## M18: AoE4 second civ: multi-civ plumbing with Abbasid data

**Outcome:** A build carries its civ end to end (paste text, JSON, API, saves, sets, links, search templates, the page), and the owner can pick Abbasid and simulate a Dark Age Abbasid build on the same game patch as English. Abbasid's own rules (wing age-up, economy, Golden Age) are M19. Source: BACKLOG item (owner via session, 2026-12-15); split from the Abbasid rules by the owner on 2026-12-19.

### Exit criteria

Confirmed by the owner in chat 2026-12-19 (`design/M18-criteria-draft.md`).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M18.1 | Abbasid game data: an aoe4world snapshot `abbasid.json` at the same patch as English and a `rules/abbasid.json` overlay (starting state, supply); the refresh script and the data-freshness check cover both civs | code | SGS-258 | done |
| M18.2 | `CivId` is `english \| abbasid` in the model, loader, catalog, validation, simulate API (which picks data by the build's civ) and OpenAPI; each saved record's `dataPatch` comes from its own civ's snapshot; English results are unchanged | code | SGS-258, SGS-259 | done |
| M18.3 | Civ choice: an optional first paste line `civ: <id>` (absent means english, so existing builds, links and templates are unchanged) round-trips with the JSON `civ`; the page has a civ picker for a new build; saved builds, named builds, sets and links keep the civ; a set may mix civs; build-search templates take the same line | code | SGS-260, SGS-261 | done |
| M18.4 | A Dark Age Abbasid build (villagers, House of Wisdom, houses, Mill on berries, gathering) simulates; a wing age-up step is rejected with a named "not modeled yet" error rather than a wrong result, until M19 | code | SGS-259, SGS-262 | done |
| M18.5 | `docs/aoe4-build-order*.md`, ARCHITECTURE.md and the OpenAPI describe two civs; unit tests cover civ round-trips and per-civ data loading; Playwright covers picking Abbasid and simulating a build | code | SGS-258, SGS-259, SGS-260, SGS-261, SGS-262, SGS-263 | done |
| M18.6 | Owner checks the changes on the PR previews and then production | evidence | owner | done |

## M19: AoE4 Abbasid rules: wing age-up, economy, Golden Age

**Outcome:** An Abbasid build ages up through House of Wisdom wings and gets the Abbasid economy and Golden Age bonuses, so the owner can simulate a full Abbasid opening into Feudal and compare it with a guide. English results are unchanged. Source: split from M18 by the owner on 2026-12-19 (`design/M18-criteria-draft.md`); M18's design names the seams (`design/M18.md`, Extension points).

### Exit criteria

Confirmed by the owner in chat 2026-12-21 as drafted from `design/M18-criteria-draft.md`; reference build: aoe4guides Eco Wing 2TC.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M19.1 | Wing age-up: researching a House of Wisdom wing in Ages I-III advances the age, each wing at most once and one per age; the Age IV wing unlocks techs only. Age waits, the age-up step kind, chart age markers and age-up times treat a wing like a landmark; the M18 `unmodeled-age-up` rejection is removed; English unchanged | code | SGS-266, SGS-271 | done |
| M19.2 | Abbasid economy: wing-gated techs need their wing; Fresh Foodstuffs; Fertile Crescent (as a wood discount, fixing the snapshot's food coding); berry bonuses and the orchard; no boar for villagers; the Military wing's free units | code | SGS-267, SGS-268, SGS-269, SGS-270 | done |
| M19.3 | Golden Age tiers 10 (+15% gather) and 20 (+20% construction): completed buildings times an in-influence fraction input (default 100%) on Abbasid builds; combat tiers ignored | code | SGS-270 | done |
| M19.4 | Reference check: the aoe4guides Eco Wing 2TC build ships and simulates with Feudal within 15 s of the guide and its villager count | code | SGS-271 | done |
| M19.5 | `docs/aoe4-build-order*.md` and the OpenAPI describe the Abbasid rules; unit tests cover each rule above; Playwright covers an Abbasid wing age-up build | code | SGS-266, SGS-267, SGS-268, SGS-269, SGS-270, SGS-271 | done |
| M19.6 | Owner checks the changes on the PR previews and then production | evidence | owner | done |

## M20: AoE4 set browser and Search readability

**Outcome:** The owner can find and open a build set they do not own from the page, without a link, and a multi-hole search reads clearly: which template lines each hole drives, how many combinations there are, how each hole's values scored, and which lines of the applied build came from holes. Source: BACKLOG items (owner via session, 2026-12-15: set discovery; 2026-12-20: Search readability); picked by the owner in chat 2026-12-22.

### Exit criteria

Confirmed by the owner in chat 2026-12-22. Owner decisions: the browser lists every set the server holds (no listed flag); saving the template with a named build or set (backlog item part 5) is deferred to a later milestone.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M20.1 | Set listing API: a paged `GET` of build sets the server holds, with a name search and a civ filter (from the members' civs), returning id, name, member names and civs, and `updatedAt`, never the edit secret or its hash; rate-limited like the other reads | code | SGS-273 | done |
| M20.2 | Set browser on the page: a browse/search surface lists sets (excluding the ones in My sets), filters by name and civ, and opens the picked set as the `?s=` link does today; an opened set is remembered on this browser as an opened set until removed | code | SGS-274, SGS-278 | done |
| M20.3 | Search hole readability: focusing a hole row highlights its `{NAME}` uses in the template body and the row shows its use count; the total combination count shows beside the budget | code | SGS-275 | done |
| M20.4 | Per-hole scores: each hole row shows the best score found at each of its values, from every evaluated candidate (a worker-protocol field), not only the top 10 rows | code | SGS-276 | done |
| M20.5 | After Apply or Add to set, the lines that came from holes are marked with the chosen value and the range searched, and the Search template (body and form) survives a reload on this browser | code | SGS-277, SGS-279 | done |
| M20.6 | `docs/aoe4-build-order*.md` and the OpenAPI describe the set listing and the Search changes; unit tests cover each rule above; Playwright covers browsing to and opening an unowned set and a multi-hole search's highlight, counts and marks | code | SGS-273, SGS-274, SGS-275, SGS-276, SGS-277, SGS-278, SGS-279 | done |
| M20.7 | Owner checks the changes on the PR previews and then production | evidence | owner | done |

## M21: AoE4 simulator checked against published build guides

**Outcome:** The owner can see how closely the simulator follows published build guides, checkpoint by checkpoint, and its gather numbers are corrected where several guides agree they are off. Source: BACKLOG item on provisional gather rates, and the published-builds half of the sim-accuracy item; picked by the owner in chat 2027-01-01. Checking against real games comes in a later milestone.

### Exit criteria

Confirmed by the owner in chat 2027-01-01. Owner decisions: guides first, real games later; start from the guides the repo already follows; each guide has its own selected checkpoints, not only Feudal and Castle, and the list is stored with the guide, not picked on the page; the tolerances in M21.5 are agreed, with per-checkpoint exceptions; macromindgg's English 2 TC and Abbasid 3-4 Town Center Boom cover Castle; aoe4guides.com builds are read from `/api/builds/<id>`.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M21.1 | Guide references: 4 to 6 published guides are stored with their URL, patch or season, and date read, each with its own selected list of checkpoints. A checkpoint is a time and an expected outcome of any supported kind: age reached, total villagers, villagers on a resource, a building or tech done, a unit out, or resources banked. They include the four guides the repo already follows (three English, one Abbasid) and at least one that reaches Castle | code | SGS-280, SGS-282, SGS-281, SGS-284 | done |
| M21.2 | No circular checks: a stored guide's build never uses one of its own checkpoints as a step trigger, and a test enforces it; guide steps the build format cannot express are listed with the guide | code | SGS-280, SGS-282, SGS-281 | done |
| M21.3 | Comparison report: one command runs every stored guide and prints, per checkpoint, the guide value, the simulated value, and the signed difference, plus a summary per guide and per checkpoint kind | code | SGS-280, SGS-283 | done |
| M21.4 | Corrected numbers: a gather, walk, or build number changes only when at least two guides miss in the same direction or a better source is cited, and its `source` records the reason and patch; every number left alone keeps its `unverified` label. The prebuilt builds still meet their production floors | code | SGS-284 | done |
| M21.5 | Tolerance: a test holds every checkpoint to its tolerance, including at least two guides that were not used to change a number. Defaults: 15 s and 1 villager up to Feudal, 30 s and 2 villagers after it; resources banked are reported, not enforced. A checkpoint may set its own tolerance with a written reason | code | SGS-284 | done |
| M21.6 | The page and `docs/aoe4-build-order*.md` state how closely the simulator follows guides and on which patch, and say that it is not checked against real games; unit tests cover each rule above | code | SGS-283, SGS-284, SGS-285 | done |
| M21.7 | Owner checks the changes on the PR previews and then production | evidence | owner | done |

### Delivery sequence

1. Guide and checkpoint format, the four existing guides, and the comparison report on today's numbers.
2. More guides, with at least one that reaches Castle.
3. Corrected numbers, retuned prebuilt builds where needed, and the tolerance test.
4. The page and docs.

### Safety and contracts

Changed numbers change the results of every existing build, saved build, set, and search, for both civs. The build format, saved records, links, and API shapes do not change. Guide text is not copied into the repo: only the build steps, checkpoint values, and the link.

## M22: AoE4 build search finds builds that are never behind a build you play

**Outcome:** The owner can give Search a reference build (a saved build, pasted build text, or the current build on the page) and get candidates that are never behind it on military spend or age-up times, within a tolerance and window they set, ranked by how far ahead they are, with each best candidate's curve shown against the reference. Source: BACKLOG item on reference-build dominance, parts 1-4 and 6; picked by the owner in chat 2027-01-01. Part 5 (Optuna objectives) stays with the Optuna item.

### Exit criteria

Agreed by the owner in chat 2027-01-01. Owner decisions: the reference may be a saved build or pasted text, and the page defaults it to the current build; Optuna support and saving the Search template stay out of M22.

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M22.1 | Reference directive: a search template can name a reference build, as a saved build id or as build text, and a curve grid (default every 10 s to the search duration); the search simulates the reference once and records its cumulative military spend, villager count, banked resources and age-up times on the grid. A reference that does not parse or does not run is rejected with its reason | code | SGS-286, SGS-287, SGS-288, SGS-290 | open |
| M22.2 | Behind constraint: each candidate gets a `behind` value, the largest shortfall over grid times in military spend and per age in age-up time against the reference; a candidate is feasible only when `behind` is within tolerance; a rejected candidate carries its shortfall (amount, kind, and time), and when none is feasible the least-behind candidates are reported as such | code | SGS-288, SGS-290 | open |
| M22.3 | Loosening: a template can set a resource and a time tolerance and a protected window (from and to times) outside which military spend may fall behind; age-up times are checked in every case | code | SGS-287, SGS-288 | open |
| M22.4 | Gain score: the area between the candidate's and the reference's military spend curves over the grid can be used as the spend term of the score | code | SGS-287, SGS-288 | open |
| M22.5 | Page Search view: the owner picks the reference (the current build by default, a saved build, or pasted text) and sets tolerance and window; each best candidate shows its `behind` and gain and a chart of its military spend and villager curves against the reference's | code | SGS-289, SGS-291, SGS-292 | open |
| M22.6 | `docs/aoe4-build-order-search.md` and the README section "Improving on a build you play" describe the directive, constraint, loosening and gain as built; unit tests cover each rule above | code | SGS-293 | open |
| M22.7 | Owner checks the changes on the PR previews and then production | evidence | owner | open |

### Delivery sequence

1. Reference directive and its curves in native searchBuilds.
2. The behind constraint, loosening, and the gain score.
3. The page Search view.
4. Docs.

### Safety and contracts

A template without a reference searches exactly as today: same candidates, scores and results. The build format, saved builds, sets, links, and API shapes for existing callers do not change; any new request field is optional. The Search template is still kept per browser only (saving it with a build is a later item). Bugs, missing tests and cleanups found on the way go to `/code-factory:plan`, not this milestone.
