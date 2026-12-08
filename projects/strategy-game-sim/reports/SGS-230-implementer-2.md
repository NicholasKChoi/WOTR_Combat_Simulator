# SGS-230 implementer report 2

- Ticket: SGS-230, set member lines, run legend, tooltip and layout specs on the set fixture (test-only)
- Branch: `sgs-230-set-lines-legend-specs`, base `origin/main` d8ae668
- Tip: `6ff7dc63ca51ff49679966af8a086f27300de709` (one commit on top of the base)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-230-set-lines-legend-specs`
- No production file, doc or shared helper (`acceptance/helpers.ts`) changed.

## Files touched

- `acceptance/aoe4-build-sets-compare.spec.ts`: new describes "the lines and legends of a set" (11 tests) and "the union x axis and the axis labels of a set" (2 tests), with a `beforeAll` that creates a 3-member set (durations 600/1200/900 s, different names and villager counts) and two sets where member 2 (member 3) alone has a knight/longbow run.
- `acceptance/aoe4-chart-views.spec.ts`: new describe "AoE4 chart views for a set" (3 tests, 3 set fixtures in `beforeAll`); the existing "a hidden series stays hidden across the Rate and Villagers switch" tail moved into the shared `expectWoodHiddenAcrossViews` helper (same assertions, now parameterised by run-key prefix).
- `acceptance/aoe4-chart-layout.spec.ts`: new "after a reorder on a set ..." case; the collapse and two-reorder steps of the existing case moved into `collapseGatheredAndReorder`, used by both (same assertions).
- `acceptance/aoe4-gathered-resources.spec.ts`: new "draws a later set member line from that member run, dashed, while the bare line has no dash".
- `acceptance/aoe4-help-modal.spec.ts`: a `beforeAll` builds a 2-member set from the Knight/Longbow template (asserts first that member 2 upgrades a unit line); the charts-section test and the "legend lives only in the modal" test now open it, assert the run legend and a ring (`chart-run-upgrade-dot`), and the term list gains the line-style and ring words.

## Tests run

Single-file commands, each run through `run.sh` with `commands.acceptanceSetup` first (`link-node-modules.sh . && npm run acceptance:setup`) and then `timeout ... npx playwright test <file>`:

- `acceptance/aoe4-build-sets-compare.spec.ts`, `aoe4-chart-views.spec.ts`, `aoe4-gathered-resources.spec.ts`, `aoe4-chart-layout.spec.ts` together: 78 passed.
- `acceptance/aoe4-help-modal.spec.ts`: 15 passed.
- `npm test` (vitest): 106 files passed, 1 skipped (the blob live test named in Tooling gaps); 3513 tests passed, 9 skipped.
- Not run: "each new case fails at the base where `?s=` opens no set". The new cases open `?s=` sets, which the base before the set work cannot open. I did not check out that base.

Invariants the specs encode: dash per position (none, `6 4`, `2 3`) with one stroke across members; series legend lists bare keys once and toggles that key in every member; a key only a later member has gets one item with that member's line style and the line's colour; run legend after the series legend, only with 2+ drawn runs, absent from a collapsed chart; tooltip names `Food (<position>. <name>)`, bare `Food` with one run; the axis runs to the longest (non-active) member and a shorter line ends before it; one axis label and no overlap with number ticks at 1280 px; Buildings offsets equal for a shared building, distinct across buildings; Villagers paths come from each member's own gatherers; hidden series stay hidden in every member line.

## Pre-existing tests edited

- `aoe4-help-modal.spec.ts: the charts section names each live chart feature, and the modal carries no caveat`: setup now opens the set fixture instead of selecting a build and filling duration 900; the term list replaces the dropped `dashed` term with the second-build and third-build line-style words and the ring words; added ring, dot and run legend assertions. Allowed by the ticket's help-modal paragraph.
- `aoe4-help-modal.spec.ts: the legend lives only in the modal in every page state, and the other page help text stays`: the held first load opens `?s=<set>` instead of the plain page; added run legend and ring assertions after the first run. Same allowance.
- `aoe4-chart-views.spec.ts: a hidden series stays hidden across the Rate and Villagers switch`: loop body moved into `expectWoodHiddenAcrossViews(page, woodItem, [''])`; same assertions. Refactor needed for `lint:dup`.
- `aoe4-chart-layout.spec.ts: after a reorder the step band shows on expanded charts and not on a collapsed one`: steps moved into `collapseGatheredAndReorder`; same assertions. Same reason.

## Doc claims

No docs changed. Comments added:
- `aoe4-chart-views.spec.ts` "Each prefix names one run's lines: '' the bare line, 'm2:' and 'm3:' the later members'." is true of the `prefixes` argument of `expectWoodHiddenAcrossViews` and its two call sites.
- `aoe4-chart-views.spec.ts` "Resolves with the three food paths of Gather rates once two reads in a row agree." is true of `settledFoodPaths` (polls until the JSON of consecutive reads is equal, returns the last).

## Pinned outputs

None. Design literals are used, not imported (`6 4`, `2 3`, `solid|dashed|dotted`, `m2:`/`m3:`, `Food (<n>. <name>)`).

## Mutation checks

`mutation-items.sh` line: `at 6ff7dc63ca51ff49679966af8a086f27300de709 d4d68e3a9eaa17ca` (final tip; the table was built from it, and every item whose line or text changed after earlier runs was re-run).

Checks ran in the `mutate-SGS-230` scratch (`checkout.sh scratch`), provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`; breaks applied by script and reset after each run. `tree-record.sh` of the task checkout before and after: status listing empty both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). The scratch was removed afterwards.

Abbreviations: C = `aoe4-build-sets-compare.spec.ts`, V = `aoe4-chart-views.spec.ts`, L = `aoe4-chart-layout.spec.ts`, G = `aoe4-gathered-resources.spec.ts`, H = `aoe4-help-modal.spec.ts`; CR = `chart-rows.ts`, LC = `line-chart.tsx`, CL = `chart-legend.tsx`, RS = `results.tsx` (all under `components/apps/aoe4-build-order/`). A toPass item reports its failure at the statement's closing `}).toPass()` line; the cell gives that line and the inner assertion's message.

| item | break | failing line |
|------|-------|--------------|
| C:327 (hoveredNames toPass) | LC Tooltip `wrapperStyle display none` | C:335 (`toBeVisible` received hidden) |
| C:332 | same | C:335 |
| C:334 | LC every Line `tooltipType="none"` | C:335 (`names.length` received 0) |
| C:345 | CR dash position 1 `'1 1'` | C:345 |
| C:346 | CR position 2 `'5 4'` | C:346 |
| C:347 | CR position 3 `'1 3'` | C:347 |
| C:349 | CR `seriesColor` returns `'red'` | C:349 |
| C:350 | CR m2 line colour `#000000` | C:350 |
| C:351 | CR m3 line colour `#000000` | C:351 |
| C:359 | CL series items `.slice(0,0)` | C:359 |
| C:360 | CR `legendItems` duplicates every key | C:360 |
| C:361 | CR `legendItems` one item per run key `m2:food` etc. (rejected alternative, working) | C:361 |
| C:366 | CL series items `.slice(0,1)` | C:366 |
| C:374 | CL item `onClick` no-op | C:374 |
| C:377 | CR `toggleHidden` only adds | C:377 |
| C:389 | LC `runLines(runs.slice(0,1))` (draws only the active member) | C:389 (both positions) |
| C:392 | CR `legendItems` duplicates keys | C:392 (both positions) |
| C:394 | CR legend swatch style always `solid` | C:394 (both positions) |
| C:396 | CR legend swatch colour `#000000` | C:396 (both positions) |
| C:399 | CL `onClick` no-op | C:399 (both positions) |
| C:400 | CL `aria-pressed={true}` | C:400 (both positions) |
| C:408 | LC run legend `false &&` | C:408 |
| C:422 | LC run legend rendered before the series legend | C:422 |
| C:423 | CR `RUN_LINE_STYLE` 2 is `dotted` | C:423 |
| C:436 | CL series legend test id renamed | C:436 |
| C:437 | LC run legend shown at `>= 1` drawn runs | C:437 |
| C:443 | LC run legend `false &&` | C:443 |
| C:445 | LC body div, body row and `collapsed ? null` all ignore collapse | C:445 |
| C:446 | LC `collapsed ? null` removed (hidden div keeps content) | C:446 |
| C:448 | LC run legend suppressed after the chart was ever collapsed | C:448 |
| C:455 | CR line name `s.name` always | C:455 |
| C:463 | CR suffix when `drawnRunCount >= 1` | C:463 |
| C:473 | fixture `MEMBER_SECONDS = [1200, 600, 900]` | C:473 |
| C:476 | CR `toChartRows` rows from member 1's times only (axis ends at the active member) | C:476 |
| C:490 | `setViewportSize` width 1000 | C:490 |
| C:491 | LC `runLines(runs.slice(0,1))` | C:491 |
| C:493 (wrapper) | LC XAxis `label="t"` | C:503 (`axis labels` length 2) |
| C:495 | same break | C:503 |
| C:498 | LC YAxis `ticks={[0]}` | C:503 (`number ticks` received 1) |
| C:501 | LC YAxis `width={6}` | C:503 (`label overlaps tick "12"`) |
| L:556 | LC step band test id renamed | L:556 |
| L:557 | LC `runLines(highlight ? runs.slice(0,1) : runs)` | L:557 |
| L:559 | LC collapsed chart renders a `chart-step-band` element when a step is highlighted | L:559 |
| V:94 (existing test) | CR `hidden: false` | V:94 |
| V:94 (set test) | CR `hidden: false`; and CR hide only the bare line | V:94 |
| V:95 (existing test) | CR `hidden: hidden.size > 0` | V:95 |
| V:95 (set test) | same | V:95 |
| V:350 | fixture `SHEEP_ONLY_PASTE` builds a barracks | V:350 |
| V:352 | fixture `THIRD_PASTE` equals the first member's | V:352 |
| V:364 (wrapper) | CR offset per run (m2 line scaled by 0.5) | V:369 (`toBe` 125.125 vs 142.563) |
| V:366 | same | V:369 |
| V:367 | CR m2 capital-town-center lifted by an extra 0.1 | V:369 (Expected 160, Received 144.5) |
| V:368 | CR `lineOffsets` all 0 | V:369 (`not.toBe`) |
| V:375 | RS Units y label `'Bldgs'` | V:375 |
| V:376 | LC `runLines(runs.slice(0,1))` | V:376 |
| V:377 | CR every run draws the union of keys (alternative, working) | V:377 |
| V:378 | CR hide bare capital-town-center | V:378 |
| V:379 | CR hide m2 capital-town-center | V:379 |
| V:385 | CR every member's rows take member 1's values | V:385 |
| V:389 | RS Gather rates y label `'Gatherers'` | V:389 |
| V:399 | CL `onClick` no-op | V:399 |
| G:114 | CR hide the bare food line | G:114 |
| G:115 | LC `runLines(runs.slice(0,1))` | G:115 |
| G:117 | CR every member's rows take member 1's values | G:117 |
| G:118 | CR position 2 dash `'5 4'` | G:118 |
| G:119 | CR position 1 dash `'1 1'` | G:119 |
| H:94 | fixture `UPGRADE_SECONDS = 300` | H:94 |
| H:365 | LC ring test id renamed | H:365 |
| H:366 | LC run legend `false &&` | H:366 |
| H:406 | same run legend break | H:406 |
| H:407 | LC ring test id renamed | H:407 |

Test items and claim rows (a test row names the file:line of the test; each claim row carries the break and the assertion that fails it):

| item | claim or break | failing line |
|------|----------------|--------------|
| C:340 test | claim "bare line solid", "6 4", "2 3", "one stroke" | C:345, C:346, C:347, C:349 to C:351 (rows above) |
| C:340 claim "in every resource chart" (claim row) | LC `strokeDasharray` dropped for one chart: gather-rates, gathered-resources, floating-resources (three runs) | C:346 each |
| C:340 claim "the Units chart" (claim row) | LC `strokeDasharray` dropped for `chart-units-produced` | C:346 |
| C:340 claim "draws a later member, not only the active one" (claim row) | LC `runLines(runs.slice(0,1))` | C:344 (count 1 for each of the three lines) |
| C:355 test claim "lists a key once" (claim row) | CR duplicate keys | C:360 |
| C:355 claim "with a bare key" (claim row) | CR per-run-key legend items | C:361 |
| C:355 claim "every chart" (claim row) | LC population chart legend emptied | C:359 (at `chart-population`) |
| C:355 claim "hides that key in all three members" (claim row) | CR only the bare line honours hidden | C:368 (`m2:food` count) |
| C:355 claim "and no other key" (claim row) | CR `hidden: hidden.size > 0` | C:369 (`wood` count) |
| C:355 claim "restores" (claim row) | CR `toggleHidden` only adds | C:377 |
| C:383 test claim "one series item" (claim row) | CR duplicate keys | C:392 |
| C:383 claim "dashed for member 2" / "dotted for member 3" (claim rows) | CR `RUN_LINE_STYLE` 2 `dotted`; 3 `dashed` | C:394 (member 2 row; member 3 row) |
| C:383 claim "in the line's colour" (claim row) | CR swatch colour fixed | C:396 |
| C:383 claim "clicking it removes that member's line" (claim row) | CL `onClick` no-op | C:399 |
| C:383 claim "key absent from the other members' runs" (claim row) | LC only the active member drawn | C:389 |
| C:404 test claim "after the series legend" (claim row) | LC order swapped | C:422 |
| C:404 claim "item per member with position / style / swatch / name" (claim rows) | CL `data-run={1}`; CR style 2 `dotted`; CL swatch `solid`; CL label without position | C:423 each |
| C:404 claim "in every chart" (claim row) | LC run legend not drawn on `chart-population` | C:408 |
| C:431 test claim "two members give two items" (claim row) | CL `runs.slice(0,1)` | C:433 |
| C:431 claim "one member gives none" (claim row) | LC `>= 1` | C:437 |
| C:431 claim "in every chart" (claim row) | LC run legend not drawn on `chart-population` | C:433 |
| C:441 test claim "no run legend when collapsed" (claim row) | LC collapse keeps content | C:446 |
| C:441 claim "returns on expand" (claim row) | LC legend lost after a collapse | C:448 |
| C:451 test claim "an entry per member" / "by its line name" / "no bare entry" (claim rows) | LC members 2 and 3 `tooltipType none`; CR bare name; CR bare name for position 1 | C:455 each |
| C:451 claim "each resource chart" (claim row) | LC name stripped on `chart-floating-resources` only | C:455 (at floating) |
| C:459 test claim "bare entry" (claim row) | CR suffix with one run | C:463 |
| C:459 claim "each resource chart" (claim row) | LC floating chart named `Food (1. Compare first)` | C:463 (at floating) |
| C:471 test claim "axis reaches the longest member" (claim row) | CR rows from member 1's times only | C:476 |
| C:471 claim "a shorter member line ends before it" (claim row) | CR short runs held flat to the axis end | C:483 (poll `toBe(true)`) |
| C:471 claim "different durations" (claim row) | fixture durations `[600, 600, 900]` | C:468 |
| C:486 test claim "at 1280 px wide" (claim row) | viewport 1000 | C:490 |
| C:486 claim "three members of different durations" (claim row) | fixture durations `[600, 600, 900]` | C:468 |
| C:486 claims "one axis label", "overlaps no number tick label" (claim rows) | LC XAxis label added; LC YAxis width 6 | C:503 (messages above) |
| L:543 test claim "member lines show on expanded charts" (claim row) | LC only the active member drawn | L:550 (before the reorder); L:557 (LC drawn lines dropped while a step is highlighted) |
| L:543 claim "step band on expanded charts" (claim row) | LC band test id renamed | L:556 |
| L:543 claim "not on the collapsed one" (claim row) | LC collapsed chart draws a band | L:559 |
| V:360 test claim "ends at the bare line's height" (claim row) | CR per-run offset | V:369 |
| V:360 claim "distinct buildings at distinct heights" (claim row) | CR offsets all 0 | V:369 |
| V:372 test claim "only the later member line for a building only it has" (claim rows) | LC only active drawn; CR union drawn for every run | V:376; V:377 |
| V:372 claim "one line per member for a shared building" (claim rows) | CR hide bare / m2 capital-town-center | V:378; V:379 |
| V:382 test claim "each member line from that member's gatherers" (claim rows) | CR member 1's values for all; RS Villagers view uses member 1's run; result-series villagers view returns rates | V:385; the Villagers poll `toBe(true)` at V:395 (both of the last two) |
| V:382 claim "a hidden series stays hidden in every member line" (claim rows) | CR only the bare line honours hidden | V:94 |
| V:382 claim "across the switch" (claim row) | LC hidden set reset on a view change | V:92 (`aria-pressed` false) |
| G:106 test claim "from that member's run" (claim row) | CR every member's rows take member 1's values | G:117 |
| G:106 claim "dashed" / "bare line no dash" (claim rows) | CR position 2 `'5 4'`; position 1 `'1 1'` | G:118; G:119 |
| H:365-366 (charts-section test) claim terms "second build line style", "third build line style", "ring" (claim rows) | `page-help.tsx` text `a dashed line` to `a dash`; `a dotted line to the third` to `a dot to the third`; `a dashed or dotted ring` to `a dashed or dotted circle` | H:383 (the term loop) each |

Two defects found by this mutation pass and fixed before the final tip: the Gathered resources case first ran members of 600 s and 300 s, so the path assertion passed from duration alone; and its first villager-count fixture produced identical food. It now uses two 300 s members with different starting villagers (4 sheep and 2 wood, against 6 sheep), and the break "every member's rows take member 1's values" fails it at G:117. Two assertions that no break could fail (a `isFinite` check and a "other charts keep their legend" count) were deleted.

## Codegen, build, lint

- codegen: not set. `build` (`link-node-modules.sh . && npx next build`): succeeded. `lint` (`npx tsc --noEmit && npm run lint:dup`): zero errors, 0 clones in both jscpd configs.
- `git diff --stat origin/main`: only the five acceptance files.

## Invariant check

INVARIANTS.md A1 to A3 and the site and combat invariants do not apply (no production path touched). The new specs use `uniqueClient` ids, so the 30/h save budget is per run.

## Unverified assumptions added

None. The specs drive the real page and the real set routes.

## Defects fixed in code this ticket adds or changes

See the mutation section: the Gathered resources path assertion (weak by duration, then by equal food) fixed and re-mutated.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 6ff7dc63ca51ff49679966af8a086f27300de709
