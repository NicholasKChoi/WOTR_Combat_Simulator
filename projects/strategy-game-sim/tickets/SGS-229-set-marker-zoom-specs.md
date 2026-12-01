# SGS-229: Age-up markers, zoom and population-cap marks for set members on the set fixture

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M14
- **Priority**: medium
- **Risk**: low
- **Invariants**: none (Scope touches only `acceptance/*.spec.ts`; no INVARIANTS.md entry lists `acceptance/**` in its `Paths:`)
- **Unverified assumptions**: SGS-223's `Results` draws `chart-run-marker` (`data-run`, `data-at`, `data-label`, a `<title>` child), the run legend (`chart-run-legend`, `chart-run-legend-item`) and a `chart-time-mark` per run with `data-run` and that run's dash, and SGS-225's page opens `?s=<id>` and passes every member's run to the charts, none of which a unit test renders, so these specs are their first real exchange; Playwright lets a `beforeAll` hook use the `request` fixture to call `createSetFixture`; the page's `set-member` buttons switch the active member with no confirm while the editor is unedited; the shared save rate budget (30 per hour per client key) is not spent by one fixture of three or four writes under a fresh `uniqueClient` key
- **LOC estimate**: 0 (test-only: three acceptance spec files gain about 8-10 cases, roughly 250 test lines; no business logic)
- **Depends on**: SGS-225
- **On merge**: none
- **Source**: `plans/M14-20261201.md` outline T2; `design/M14.md` Behavior rules "charts" (main run, markers of the other runs, pop-cap mark, x axis); owner answers 2026-12-01 (the active member gets the full chart treatment; other runs' age-ups are unlabelled; every run that reached 200 gets a pop-cap mark with `data-run`, only the active run's is labelled, the others carry a hover title); criteria M14.2, M14.4

Branch: `sgs-229-set-marker-zoom-specs`.

## Context

SGS-223 removes the acceptance cases that asserted a pinned run on the charts and writes no replacement, because no page opened a set yet; with SGS-225 a set opens, so the multi-run behavior of zoom, marker labels and the population cap mark has no browser coverage until this ticket. It restores that coverage on the set fixture (`createSetFixture`, SGS-225) in the three specs the deletions came from, rewritten to the design's rules for members instead of the pin's.

## Scope

All edits are in `acceptance/aoe4-chart-zoom.spec.ts`, `acceptance/aoe4-marker-labels.spec.ts` and `acceptance/aoe4-population-cap-mark.spec.ts`, at their state after SGS-223 (its deletions are in; read them from SGS-223's branch tip or merged code, not from `origin/main`). No page, component, helper or doc code changes; `createSetFixture(request, builds, client?)` returning `{setId, memberIds, editSecret}` is SGS-225's and is only called. Names the specs use are contract names: `chart-run-marker` (`data-run`, `data-at`, `data-label`, a `<title>` child), `chart-marker`, `chart-run-legend`, `chart-run-legend-item` (`data-run`), `chart-time-mark` (`data-run`, `data-at`, `stroke-dasharray`), `set-member` (`data-position`, `aria-pressed`), `RUN_STROKE_DASH` (imported, never retyped as literals), and each member's own simulate reply for expected times.

Set fixture rules shared by the cases below. Each spec file creates its set once per describe (a `beforeAll` over `createSetFixture` with a fresh `uniqueClient` key), not once per test, and opens it by `?s=<setId>`. Members are the shipped template build JSON (examples: `english-knight-longbow`, which has age-ups, and the default build, which reaches the population cap at 1095 s in a 1200 s run) or a hand-written order, each with its own name and duration. Every case that depends on member data first asserts that data from the member's simulate reply (an age-up exists inside and outside the window, a member reaches 200 or does not, two members' age-up times differ), so a tuning change fails loudly. Expected values (marker times, cap times) come from that member's own reply, never hard-coded.

`acceptance/aoe4-chart-zoom.spec.ts` (restores the cases SGS-223 deleted at base lines 389, 442 and the pin step of 635):
- Non-active members' age-up markers follow the zoom window: with a window that holds some of a non-active member's age-ups and excludes others, the `chart-run-marker` times of that member on the Gather rates chart are exactly its `age-up` markers inside the window; no other marker kind is drawn for it; none carries a text label; each has the member's position in `data-run`; the active member's `chart-marker` times still equal its markers inside the window; labels do not overlap (layout values read in one evaluate under `toPass`/`expect.poll`, per LESSONS).
- The run legend with every series line hidden: it is present only while at least two members have an age-up inside the window (a window holding none, a window holding one member's, a window holding both), and absent on a collapsed chart.
- The window survives a member switch (replaces the pin/unpin step): zoom, collapse and expand, reorder, a view toggle, then a switch of the active member through `set-member`; the window is the same after each, and after the switch the previously active member's markers are `chart-run-marker` and the new active member's are `chart-marker`.
- The describe and test titles that still say pinned or pin after SGS-223's edits are renamed to say set members.

`acceptance/aoe4-marker-labels.spec.ts` (restores base lines 194 and the pin step of 219):
- Age-ups of non-active members follow the Age-up toggle on every chart and other kinds' toggles do not touch them: with a three-member set open, the count of `chart-run-marker` on each chart equals the non-active members' age-ups with the Age-up kind shown, is 0 with it hidden, and returns when it is shown again; each is drawn with that member's dash (`RUN_STROKE_DASH` for its position) and has no `text` sibling; the run legend stays while series lines are visible.
- When the active member has no age-up marker, the other members' age-ups are drawn whatever the control shows: a member whose reply holds no `age-up` marker is made active by `set-member`, and every non-active member's age-ups are drawn on every chart.
- Hidden marker kinds survive a member switch (replaces the pin step): hide a kind the new active member also has, switch the active member, and the item stays unpressed and the active member's `chart-marker` count equals its markers minus the hidden kind.

`acceptance/aoe4-population-cap-mark.spec.ts` (rewrites base lines 122, 227 and 240 to the design rule):
- A set of three members, two that reach 200 at different times and one that does not (checked from their replies, the third made active in a second case): on Population and Units produced there is exactly one `chart-time-mark` per member that reached the cap, each with `data-run` its position, `data-at` that member's own cap time, and that member's dash; none on a member that did not reach it; no other chart carries one.
- Only the active member's mark is labelled: exactly one `Population cap <m:ss>` text on the chart, at the active member's mark; every other mark has a hover title naming its member by `<position>. <name>` and its time. After a member switch the label moves to the new active member's mark and the previous one becomes unlabelled.
- Hiding every marker kind, hovering a Markers entry and switching the member leave every drawn mark where it was (layout read in one evaluate under `toPass`), on both marked charts (the rewrite of the pin step of base line 109's table).
- Each mark follows the zoom window on its own time: a window that holds one member's cap time and not another's draws that mark and not the other's, on the Units produced chart while the Population chart is unzoomed keeps all of them, and a reset draws them all again.
- With the active member not having reached 200 while the others did (base lines 227 and 240, inverted to the design rule), the others' marks are drawn on both charts and none is labelled.

Existing tests (searched the three specs and the shared acceptance helpers for `pin-run`, `pinned`, `PINNED_LINE`, `chart-pinned` and `compare-row`): after SGS-223's deletions a test of unchanged behavior keeps its assertions; what remains of a base test that SGS-223 only trimmed (for example the markers-follow-the-window test, the hidden-kinds test) is kept as SGS-223 left it, and the new cases are separate tests, not edits of those. An unused `PINNED_LINE` or `loadPinned`-style constant left behind in these three files is removed (a type or lint error otherwise).

**Out of scope:** the other specs SGS-223 trimmed (upgrade-dot rings, chart views, layout, gathered resources, help modal, the compare spec), the compare table, any change to `createSetFixture` or other helpers, the page, charts and docs.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `aoe4-chart-zoom.spec.ts` holds a test on a set with a non-active member whose `chart-run-marker` times, inside a zoom window that includes some of its age-ups and excludes others, equal exactly that member's `age-up` markers inside the window, have the member's position in `data-run`, no text label and no other marker kind; the active member's `chart-marker` times equal its markers inside the window and no labels overlap. It fails if a non-active member's markers ignore the window, an unlabelled marker gets a label, or a non-age-up kind is drawn for it. The test fails at the base, where `?s=` opens nothing.
- [ ] `aoe4-chart-zoom.spec.ts` holds a test of the run legend with all series lines hidden: present exactly while at least two members have an age-up inside the window (windows with none, one and both members' age-ups, each asserted from the replies) and absent on a collapsed chart. It fails if the legend shows for one drawn run or stays when no age-up is in the window.
- [ ] `aoe4-chart-zoom.spec.ts` holds a test that a zoom window is unchanged after collapse and expand, reorder, a view toggle and a switch of the active member, and that after the switch the previously active member's age-ups are `chart-run-marker` and the new active member's are `chart-marker`. It fails if the switch resets the window or leaves the roles unchanged.
- [ ] `aoe4-marker-labels.spec.ts` holds a test that on every chart the number of `chart-run-marker` equals the non-active members' age-ups with the Age-up kind shown, is 0 with it hidden and returns when shown again, that toggling another kind changes none, and that each marker carries its member's `RUN_STROKE_DASH` dash and no text. It fails if the toggle does not reach non-active members' age-ups, a different kind's toggle hides them, or a marker is labelled.
- [ ] `aoe4-marker-labels.spec.ts` holds a test with an active member whose reply has no `age-up` marker: every non-active member's age-ups are drawn on every chart. It fails if non-active age-ups follow a toggle state the active member cannot set.
- [ ] `aoe4-marker-labels.spec.ts` holds a test that a hidden marker kind stays hidden after a member switch and the new active member's `chart-marker` count equals its markers minus that kind. It fails if the switch re-shows the kind.
- [ ] `aoe4-population-cap-mark.spec.ts` holds a test over a three-member set (two members reach 200 at different times, one never does, each asserted from its reply): on Population and Units produced, one `chart-time-mark` per member that reached the cap, with `data-run` its position, `data-at` its own cap time and its position's dash; none for the member that did not; none on any other chart. It fails if a run that reached the cap gets no mark (including a cap at 0 s when a member reaches it then), a run that did not gets one, or marks share one position's `data-run`.
- [ ] `aoe4-population-cap-mark.spec.ts` holds a test that only the active member's mark is labelled (one `Population cap` text on the chart, at its mark), every other mark has a `<title>` naming `<position>. <name>` and its time, and after a member switch the label is on the new active member's mark. It fails if two marks are labelled or the label stays on the previous active member's mark.
- [ ] `aoe4-population-cap-mark.spec.ts` holds a test that hiding every marker kind, hovering a Markers entry and switching the member leave every mark at its pixel position on both marked charts. It fails if any of them moves or removes a mark.
- [ ] `aoe4-population-cap-mark.spec.ts` holds a test that each mark follows the zoom window on its own cap time: a window containing one member's cap time and not another's draws only the first on the Units produced chart, the unzoomed Population chart keeps all, and a reset draws all. It fails if the window decision uses the active member's time for every mark.
- [ ] `aoe4-population-cap-mark.spec.ts` holds a test with an active member that did not reach 200 while another member did: the other member's mark is drawn on both charts and no mark is labelled. It fails if a run's mark depends on the active run having reached the cap.
- [ ] Each new case reads its expected times from the member's own simulate reply and first asserts the data condition it relies on; every layout comparison reads its values in one evaluate under `toPass` or `expect.poll`; no new test skips or branches on an environment value.
- [ ] Each spec file runs alone under `npm run acceptance` single-file invocation and passes, and the three files keep every test SGS-223 left unchanged passing with its assertions; no new test, title or comment names a ticket id, a pin, or a pinned run, and typecheck and `lint:dup` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
