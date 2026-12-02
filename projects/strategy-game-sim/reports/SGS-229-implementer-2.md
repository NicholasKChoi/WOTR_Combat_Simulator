# SGS-229 implementer report

- Ticket: SGS-229, Age-up markers, zoom and population-cap marks for set members on the set fixture (test-only).
- Branch: `sgs-229-set-marker-zoom-specs`, base `origin/main`.
- Tip: `8f67d6e14a6c5c28adcf116773754d2d95ba7b1a` (four commits on top of `origin/main`: b86f53e, 28c0a35, e2965a5, 8f67d6e).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-229-set-marker-zoom-specs` (clean).

## Files touched

- `acceptance/aoe4-chart-zoom.spec.ts`: new describe "AoE4 chart zoom set members" (3 tests), shared `readMarkers` helper extracted for the existing marker test, one pre-existing test edited.
- `acceptance/aoe4-marker-labels.spec.ts`: new describe "AoE4 marker control on a set" (3 tests), one pre-existing test edited.
- `acceptance/aoe4-population-cap-mark.spec.ts`: new describe "AoE4 population cap marks of a set" (6 tests: 5 plus the per-chart pair), two pinned tests deleted, one pre-existing test edited.

No production code, lockfile or config changed (`git diff --stat origin/main`: the three spec files only, 404 insertions, 43 deletions).

## Tests run

Single-file command, run at the tip from the task checkout through `run.sh` (acceptanceSetup already provisioned):
`npx playwright test acceptance/aoe4-population-cap-mark.spec.ts acceptance/aoe4-marker-labels.spec.ts acceptance/aoe4-chart-zoom.spec.ts --reporter=line` -> 62 passed.
The three files were run together as one invocation; the whole `commands.acceptance` suite was not run.

Invariants encoded:
- Non-active members' age-ups are drawn as unlabelled `chart-run-marker` lines in the member's own dash (position 1 has no dash attribute), only inside the zoom window, on every chart.
- They follow the Age-up toggle; no other kind touches them; when the active member has no age-up marker they are drawn whatever the control shows.
- The run legend appears when at least two members are drawn (with every series line hidden: only while two members have an age-up in the window; not on a collapsed chart).
- A hidden marker kind persists across a member switch; the zoom window survives collapse, reorder, view toggle and a member switch, and which age-ups are markers versus run markers swaps with the active member.
- Population cap: one `chart-time-mark` per member that reached the cap, on Population and Units produced only, at that member's own cap time, in its dash, none for a member that never reached it; only the active member's mark is labelled and the others carry a hover title naming the member; marks follow the window per chart; hiding every marker kind, hovering a Markers entry and switching the member leave every mark where it was.

Other stages: `npx tsc --noEmit` pass; `npm run lint:dup` 0 clones (both configs); `npm test` 106 files passed, 1 skipped, 3469 tests passed, 9 skipped; `npx next build` succeeded. `commands.codegen` is empty (nothing to run).

## Pre-existing tests edited

- `acceptance/aoe4-chart-zoom.spec.ts:629` "the window survives collapse, reorder and a view toggle" (renamed): its `pin-run` and `unpin-run` steps and assertions removed. Ticket rule: the scope removes pin-based coverage now that runs come from sets.
- `acceptance/aoe4-marker-labels.spec.ts:196` "the hidden kinds survive collapsing a chart and a new run, and hiding leaves the series lines" (renamed): its `pin-run` click removed. Same rule.
- `acceptance/aoe4-population-cap-mark.spec.ts:110` "on <chart>, hiding every marker kind and hovering an entry leave the one mark drawn where it was" (renamed): its `pin-run` step removed. Same rule.
- `acceptance/aoe4-population-cap-mark.spec.ts`: the two pinned tests ("a pinned run that reached the cap draws no mark..." and "...adds no mark to the Units produced chart...") deleted; the new set tests cover the same behavior with set members. The unused `bodyDuration` import went with them.
- `acceptance/aoe4-chart-zoom.spec.ts` "markers follow the window, and labels do not overlap": body moved into the shared `readMarkers` helper, assertions unchanged (needed to clear a jscpd clone).

## Doc claims

The only comment I added: `acceptance/aoe4-population-cap-mark.spec.ts` "A mark's label sits against its line; the line's box is a stroke wide." above `LABEL_GAP_PX = 4`; true by the `toBeLessThanOrEqual(LABEL_GAP_PX)` assertion at line 369, which the `Q369` break fails. No doc files changed.

## Pinned outputs

None.

## Bug regression

Not a Bug ticket.

## Mutation checks

`mutation-items.sh` line at the tip the table was built from: `at 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a 4f0abce242b77316`. The re-run at the final tip prints the same `at 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a 4f0abce242b77316` (hash unchanged).

All breaks ran in the `mutate-SGS-229` scratch (created with `checkout.sh scratch ... mutate-SGS-229 sgs-229-set-marker-zoom-specs sgs-229-set-marker-zoom-specs`, detached at the tip; the scratch was created twice and removed each time with `checkout.sh remove`). Provisioning in the scratch: `bash .claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup`, run through `run.sh <scratch>`. Every break was reset with `git checkout -- <file>` followed by `git diff --exit-code` (exit 0 each time). `tree-record.sh` on the task checkout before the first scratch and after the last removal both print `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; they match.

Some runs were made on e2965a5, which differs from the tip only by the removed zoom `bar visible` assertion (zoom lines after 829 were one higher) and the later assertion messages; the rows below use tip line numbers and the affected rows (`zoom:830`, the cap-mark inner assertions) were re-run at the tip.

Production breaks are in `components/apps/aoe4-build-order/`: `CR` = chart-runs.ts, `LC` = line-chart.tsx, `RS` = results.tsx, `SP` = set-member-picker.tsx, `CL` = chart-legend.tsx. Alternative column is filled where the item states a choice.

| Item | Break | Alternative substituted | Failing assertion |
|---|---|---|---|
| zoom:629 | LC: `useEffect(() => zoom.reset(), [collapsed])` after `useChartZoom` (collapse drops the window) | | zoom:634 |
| zoom:771 | CR `otherRunAgeUps`: `.filter(() => true)` (active run included as a run marker) | other-run set includes active | zoom:771 |
| zoom:779 (test) | CR: `if (shown) return []` (run markers vanish when zoomed) | run markers ignore the window | zoom:794 |
| zoom:784 | test input `select(0.2, 0.58)` -> `select(0.5, 0.58)` (no third-member age-up inside) | | zoom:784 |
| zoom:785 | `select(0.2, 0.58)` -> `select(0.2, 0.99)` (no age-up outside) | | zoom:785 |
| zoom:786 | `select(0.2, 0.58)` -> `select(0.22, 0.25)` (active has no marker inside) | | zoom:786 |
| zoom:794 | CR: `if (shown) return []` | | zoom:794 |
| zoom:797 (test) | LC `drawnRuns.length >= 2` -> `>= 1` (legend for one run) | legend shown for one run | zoom:802/812 (`expectLegend` calls, inside the test) |
| zoom:811 | test row `[0.54, 0.6, 1]` -> `[0.54, 0.6, 2]` | | zoom:811 |
| zoom:815 | LC `{collapsed ? null : (` -> `{false ? null : (` (body renders while collapsed) | legend drawn when collapsed | zoom:815 |
| zoom:824 (test) | CR: only run 1 dropped after a switch to member 2 | run markers not swapped on switch | zoom:848 |
| zoom:830 | LC: `useEffect(() => zoom.reset(), [activePosition])` (a member switch clears the window) | | zoom:830 |
| zoom:833 | test input `select(0.2, 0.7)` -> `select(0.02, 0.1)` (both members show no marker) | | zoom:833 |
| zoom:834 | LC `drawn` -> `(zoomed ? [] : list)` (active markers vanish when zoomed) | | zoom:834 |
| zoom:845 | SP `aria-pressed={pressed}` -> `{false}` | | zoom:845 |
| zoom:847 | LC `const active = runs[0]` (active markers do not follow the switch) | | zoom:847 |
| zoom:848 | CR: `run.position !== activePosition && !(activePosition === 2 && run.position === 1)` | | zoom:848 |
| labels:196 | RS: `useEffect(() => setHiddenKinds(new Set()), [result])` (a new run resets hidden kinds) | | labels:214 |
| labels:290 (test) | CR: `if (hiddenKinds.size > 0) return []` (any hidden kind hides run markers) | a non-age-up kind touches them | labels:307 |
| labels:290 (test, "on every chart") | LC: run markers skipped on `chart-population` | | labels:292 (`expectRunMarkers` via `openSet`) |
| labels:290 (test, "own dash") | LC: `strokeDasharray` removed from the run marker | | labels:292 |
| labels:290 (test, legend stays) | LC legend `drawnRuns.length >= 2 && !markerView.hidden.has('age-up') &&` | | labels:300 |
| labels:290 (test, unlabelled) | LC: a `<text>` child added to the run marker | | labels:292 |
| labels:295 | `ofOther` kind `'blacksmith'` -> `'other'` | | labels:295 |
| labels:296 | `drawnFor(members, [2, 3])` -> `[2]` in the dash check | | labels:296 |
| labels:310 (test) | CR: `if (hiddenKinds.has('age-up')) return []` (drop the "unless the active has no age-up" exception) | Age-up toggle always applied | labels:320 |
| labels:312 | third fixture member `setMemberBody(...)` -> `shipped(councilHall)` | | labels:312 |
| labels:319 | SP `aria-pressed={false}` | | labels:319 |
| labels:321 | CL: `kinds` always includes `'age-up'` | | labels:321 |
| labels:324 (test) | RS: `useEffect(() => setHiddenKinds(new Set()), [activePosition])` | hidden kinds reset on switch | labels:335 |
| labels:329 | `ofKind` kind `'blacksmith'` -> `'other'` | | labels:329 |
| labels:330 | `ofKind` kind `'blacksmith'` -> `'economy'` (second member has none) | | labels:330 |
| labels:334 | SP `aria-pressed={false}` | | labels:334 |
| labels:335 | RS reset-on-switch break (as labels:324) | | labels:335 |
| cap:110 | LC: `timeMarks = markerView.hidden.size > 0 ? [] : ...` | | cap:122 |
| cap:343 | first fixture member `'ENG 1TC'` -> Knight/Longbow (no cap) | | cap:343 |
| cap:344 | second member -> Knight/Longbow | | cap:344 |
| cap:345 | first member -> Spear/Longbow (same cap time) | | cap:345 |
| cap:346 | third member -> `'ENG 1TC'` (reaches the cap) | | cap:346 |
| cap:354 (test) | RS: `timeMark: populationCapMark(run.result)` for every chart (marks on other charts) | | cap:357 |
| cap:354 (test, dash) | LC: `strokeDasharray` removed from `chart-time-mark` | | cap:356 |
| cap:354 (test, run 3) | RS: run 3 gets a mark `{ at: 100, label: 'Population cap' }` | | cap:356 |
| cap:360 (test) / cap:364 / cap:367 | LC `labelled: run.position === 1` and `labelled: true` | only the first / every mark labelled | cap:367 (message "only the active member mark is labelled") |
| cap:369 | LC label `offset: 0` -> `offset: 40` | | cap:369 (message "the label sits against its own line") |
| cap:370 | LC: `<title>` always rendered | | cap:370 (message "the labelled mark has no title") |
| cap:371 | LC: `{null}` instead of the title | | cap:371 (message "the other mark carries its member title") |
| cap:381 (test) | LC: marks hidden on hover (`markerView.labelKind`) / hidden kinds (`hidden.size > 0`) | | cap:391 / cap:394 |
| cap:385 | LC: `.filter((m) => m.position !== 2)` on the marks | | cap:385 |
| cap:388 | LC `visibleMarkers([], ...)` (no active markers) | | cap:388 |
| cap:390 | CL `data-active={undefined}` | | cap:390 |
| cap:391 | LC `markerView.labelKind ? [] : ...` | | cap:391 |
| cap:393 | LC `drawn(active.markers)` (hidden kinds ignored) | | cap:393 |
| cap:394 | LC `markerView.hidden.size > 0 ? [] : ...` | | cap:394 |
| cap:396 | SP `aria-pressed={false}` | | cap:396 |
| cap:397 | RS: `useEffect(() => setHiddenKinds(new Set()), [activePosition])` | | cap:397 |
| cap:398 | LC `markerView.hidden.size > 0 && activePosition === 2 ? [] : ...` | | cap:398 |
| cap:402 (test) | LC `timeMarkDrawn`: `mark !== null && !zoomed` / `mark !== null` | window ignored for the decision | cap:409 (the `mark !== null` variant passes: Recharts drops out-of-domain lines itself; the `!zoomed` variant is the one that proves the window check) |
| cap:408 | test windows `[[0.833, 0.933, [1]], ...]` -> `[1, 2]` | | cap:408 |
| cap:409 | LC `mark !== null && !zoomed` | | cap:409 |
| cap:410 | LC `data-zoom-from={shown.from}` (always set) | | cap:410 |
| cap:411 | LC: no marks when `testId === 'chart-population'` | | cap:411 |
| cap:413 | `use-chart-zoom.ts` `reset: () => undefined` | | cap:413 |
| cap:417 (test) / cap:420 / cap:422 | LC `timeMarksToDraw` returns `[]` when the active run has no mark | marks only when the active run has one | cap:422 (message "a mark for each capped member") |
| cap:423 | LC `labelled: true` | | cap:423 (message "no mark is labelled") |
| cap:424 | LC: `{null}` instead of the title | | cap:424 (message "each mark carries its member title") |

Assertions I deleted because no break could fail them on their own line (all state gates already covered by a following poll or by the redundant precondition): the `set-member toHaveCount(3)` checks (three), `aria-pressed` waits after toggling (marker-labels, two) and after the member switch in cap (two), the series-hidden gate in `hideEverySeries`, the collapse gate before `toHaveCount(0)` of the legend, the `bar visible` check in zoom's `stays`, the third-member age-up precondition that `positions` already covers, and a `kinds.length` precondition (replaced by `chart-marker` not.toHaveCount(0), cap:388).

## Codegen, build, lint

- Codegen: `commands.codegen` empty, nothing to run.
- Build: `npx next build` succeeded (module-wide).
- Lint: `npx tsc --noEmit` pass; `npm run lint:dup` 0 clones.
- Unit: `npm test` 3469 passed, 9 skipped, 106 files passed, 1 skipped.
- Every stage ran; none skipped.

## Invariant check

- Specs only: no production file touched, so the production invariants hold unchanged.
- Shared-save budget: each describe creates one fixture under its own `uniqueClient` key (marker-labels creates two sets of three writes under one key, well below 30 per hour).
- The `readMarkers` extraction left the old zoom test's assertions untouched.

## Unverified assumptions

Listed in the ticket already; each stood in for by the live page and API in the spec run (no fakes): `createSetFixture` works from a `beforeAll` using the `request` fixture; `set-member` buttons switch with no confirm; the shipped build JSON is accepted by named-build POST and by `simulateOk` with `{buildOrder, inputs:{durationSeconds}}`; the page's replies equal the `simulateOk` replies (the tests compare drawn markers and cap times with `simulateOk` output and pass). Additional, not in the ticket: `chart-run-marker` and `chart-time-mark` keep their `<title>` or `<text>` as children of the same parent `g` (the specs read `parentElement.querySelector('text')`); Recharts drops `ReferenceLine`s whose x is outside the zoom domain, so window-dependent assertions need a break that removes lines inside the window, not one that keeps lines outside. No fake stands in for either.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a
