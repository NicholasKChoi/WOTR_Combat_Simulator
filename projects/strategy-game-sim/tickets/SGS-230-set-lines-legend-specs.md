# SGS-230: Member lines, run legend, tooltip and layout specs on the set fixture

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M14
- **Priority**: medium
- **Risk**: low
- **Invariants**: none
- **Unverified assumptions**: none
- **LOC estimate**: 0 (test-only: about 14 acceptance cases across five spec files, no business logic)
- **Depends on**: SGS-225, SGS-227
- **On merge**: none
- **Source**: `plans/M14-20261201.md` outline T3; `design/M14.md` Behavior rules "charts" (series keys, style, legend, main run, x axis) and Contracts "Compare and charts"; owner answer O1 (2026-12-01, the active member gets the full chart treatment); criteria M14.2, M14.4

Branch: `sgs-230-set-lines-legend-specs`.

## Context

SGS-223 deleted every acceptance assertion of a drawn pinned chart element and wrote no replacement, because sets could not open yet. This ticket restores that coverage for the line, legend, tooltip and layout families on the set fixture (`createSetFixture`, SGS-225): lines of members 2 and 3 keyed `m2:` and `m3:`, drawn solid, `6 4` and `2 3` in the series colour, one series legend item per key, the run legend shown only with 2+ drawn runs, the tooltip listing every drawn run's line by its line name, and the axis, offset and layout cases the pin used to cover. Test-only: no production file changes, and no docs change.

## Scope

All edits are in `acceptance/`. Each new case opens a set made by `createSetFixture` (one fixture per describe in a `beforeAll`, writes through `uniqueClient` or `gatedTest`, as SGS-225's specs do) and drives the real page. Contract names and test ids are the design's and SGS-223's end state: data keys `runKey(p, key)` (bare key for position 1, `m2:<key>`, `m3:<key>`), dashes none, `6 4`, `2 3` for positions 1, 2, 3, `chart-run-legend` and `chart-run-legend-item` (`data-run`, `data-line-style` `solid`, `dashed`, `dotted`), line name `<series name> (<position>. <member name>)` when 2+ runs are drawn and the bare series name when one is. Use the design's literals; do not import `RUN_STROKE_DASH` or `runKey`, so a wrong value in either still fails here. No edit to the shared acceptance helper module (sibling tickets edit it); a helper only these specs need stays local to the spec file.

Fixture rule: every case first asserts the data condition it depends on (members have different names; durations differ where a case needs a shorter member; a key only one member has really is only in that member's run), so a change to the fixture builds fails loudly. Member builds are save bodies the implementer chooses (the `buildOrderFrom` and `saveBody` helpers are examples).

`acceptance/aoe4-build-sets-compare.spec.ts` (created by SGS-225; this ticket adds describes, and SGS-227 adds others to the same file, hence both Depends-on entries) gains the cases that the pin-compare spec's chart tests covered, on a 3-member set unless a case says otherwise:
- Dashes and colour: in every resource chart and in the Units chart, a key all members have is solid for the bare line, `6 4` for `m2:` and `2 3` for `m3:`, with one `stroke` across the three.
- Series legend: each chart lists a key once, with bare `data-series` values only (no `m2:`/`m3:` item), and a legend item hides and restores that key's line in every member's run and in no other key.
- A key only a later member has: one series legend item, whose swatch carries that member's line style (dashed for member 2, dotted for member 3) in the line's colour, and clicking it hides that member's line.
- Run legend: `chart-run-legend` follows the series legend, with one item per member carrying `data-run` and `data-line-style` and a swatch drawn in that dash; a 2-member set gives two items; a 1-member set gives none and its lines keep the bare names; a collapsed chart shows none and it returns on expand.
- Tooltip (owner O1: every drawn run's line is listed by its line name): hovering a plot lists a food entry per member named by the design's line-name rule and no bare entry; with a 1-member set the entry is the bare name.
- Union x axis and gap: with members of different durations the axis runs to the longest member's end, and a shorter member's line ends before the longer members' lines (compared from one `readLayout` read under `expect.poll` or `toPass`, per LESSONS).
- Axis labels: at 1280 px wide with three members of different durations, no chart's axis label overlaps a number tick label.

`acceptance/aoe4-chart-views.spec.ts` gains, on a set fixture, the cases SGS-223 deleted: in Buildings view a member's line for a building every member has ends at the same height as the active member's line for it, distinct buildings stay at distinct heights; in Gather rates Villagers view each member's line is drawn from that member's own gatherers (the three paths differ from each other and from the Rate view) and a hidden series stays hidden in every member's line across Rate and Villagers; in Buildings view a building only a later member has draws only that member's `m2:`/`m3:` line while a shared building draws one line per member.

`acceptance/aoe4-chart-layout.spec.ts` gains the reorder case on a set fixture: after a collapse and two reorders, the members' `m2:` lines and the step band show on the expanded charts and not on the collapsed one (the old case's shape, with member lines in place of pinned lines).

`acceptance/aoe4-gathered-resources.spec.ts` gains the overlay half SGS-223 deleted from "Gathered resources chart": on a set fixture, the Gathered resources chart draws each later member's line from that member's own run (its path differs from the bare line), dashed as designed, while the bare line has no dash.

`acceptance/aoe4-help-modal.spec.ts`: two existing tests pinned a run to get the run legend and a dashed ring on screen (the charts-section test; the test that the legend lives only in the modal). They now open a set fixture instead, and assert what SGS-223 removed: the run legend is present, a non-active member's ring (`chart-run-upgrade-dot`) is present in the Units chart beside the active member's `chart-upgrade-dot`, and the Charts help section names the other-member line styles and rings the page now draws (the words come from the end-state `page-help.tsx` Charts section; the section test's term list gains them, replacing the dropped `dashed` term). SGS-227 may have already changed the pin steps of these tests; keep its edit and make the end state the set fixture. A member's build must have upgrades for the ring to exist: the case asserts that first.

Docs and comments: searched `docs/`, the READMEs, `ARCHITECTURE.md`, the AoE4 lib and component sources and `acceptance/` for the five spec names and for "pin-compare"; no doc or comment names them, so no doc edit.

Existing tests: other tests in the five files keep their assertions. Only the two help-modal tests above change setup. A test in any other file that depends on these specs: none found.

**Out of scope:** any production code or doc; the shared acceptance helper module; upgrade-dot ring and tier-text specs (SGS-228), zoom, marker and population-cap specs (SGS-229); the compare table and pin removal (SGS-227); set open/save specs (SGS-225, SGS-226); unit tests.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A 3-member set drawn in every resource chart and in the Units chart has one line per member for a key all members have: the bare line has no dash, the `m2:` line `6 4`, the `m3:` line `2 3`, and all three share one stroke. The case fails at a page that draws a later member solid or in another colour, or that draws only the active member.
- [ ] Each chart's series legend lists every key once with bare `data-series` values; clicking an item hides that key's line in all three members and leaves other keys, then clicking again restores all three. The case fails if only the bare line hides, or an `m2:`/`m3:` legend item exists.
- [ ] A key only member 2 has (and one only member 3 has) has one series legend item with a dashed (dotted) swatch in the line's stroke colour; clicking it removes that member's line. The case first asserts the key is absent from the other members' runs.
- [ ] `chart-run-legend` comes after the series legend and holds one `chart-run-legend-item` per member with `data-run` 1 to 3, `data-line-style` `solid`, `dashed`, `dotted` and a swatch in that dash; a 2-member set has two items, a 1-member set has no run legend and bare line names, and a collapsed chart has none until expanded. The case fails if the legend shows with one drawn run, or an item's style does not follow its position.
- [ ] The tooltip on each resource chart lists a food entry per member named by the design's line-name rule and no bare food entry when 2+ members are drawn, and the bare food entry for a 1-member set. The case fails if members 2 and 3 are left out of the tooltip or the suffix is missing.
- [ ] With members of different durations (asserted first), the x axis reaches the longest member's end and the shortest member's line is narrower than the longest member's, read in one `readLayout` call under a retrying assertion.
- [ ] At 1280 px wide with three members of different durations, in every chart exactly one axis label exists and it does not overlap any number tick label.
- [ ] In Buildings view, the `m2:` line of a building both members have ends at the bare line's height and distinct buildings end at distinct heights (compared from one read); a building only member 2 has has only an `m2:` line and no bare line.
- [ ] In Gather rates Villagers view the three food lines have three different paths (data condition asserted first), each differs from its Rate-view path, and a hidden series stays hidden in every member's line across Rate, Villagers and Rate.
- [ ] After collapsing one chart and reordering two, the expanded charts hold `m2:` lines and a step band on step hover and the collapsed chart holds no step band.
- [ ] The Gathered resources chart draws the later member's food line from that member's run: its path differs from the bare line, it carries a dash, and the bare line carries none.
- [ ] With a set fixture open, the two help-modal tests assert the run legend and a non-active member's ring and the active member's dot, and the Charts section contains the words naming the dashed or dotted lines and the rings; the term list no longer contains a pinned-run term. The tests fail if the section drops those words or the page draws no ring or legend.
- [ ] No existing assertion in the five spec files is removed or loosened; each new case fails at the base, where `?s=` opens no set; the five files pass under `commands.acceptance` for the named files, and `lint` (typecheck and `lint:dup`) passes.
- [ ] No INVARIANTS.md regressions

## Open questions

none
