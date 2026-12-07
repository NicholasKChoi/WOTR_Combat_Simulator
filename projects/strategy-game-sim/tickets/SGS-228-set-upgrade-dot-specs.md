# SGS-228: Upgrade-dot rings and tier texts for set members, on the set fixture

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M14
- **Priority**: medium
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3: `lib/aoe4-build-order/builds.ts` is only read for the template; no game number, payment check or timing changes)
- **Unverified assumptions**: none (every behavior the specs rely on, recharts SVG output and the set page's runs, is exercised for real by the specs)
- **LOC estimate**: 0 business logic (test-only: `acceptance/aoe4-units-chart-upgrade-dots.spec.ts` only, ~250 lines of spec)
- **Depends on**: SGS-225
- **On merge**: none
- **Source**: `plans/M14-20261201.md` outline T1 (with Q10, Q12 and owner answer O1, 2026-12-01: the active member gets filled dots, every non-active run gets rings, the dash follows position); `design/M14.md` Behavior rules "charts"; criteria M14.2, M14.4

Branch: `sgs-228-set-upgrade-dot-specs`.

## Context

The charts ticket (SGS-223) deleted every acceptance case that asserted pinned upgrade dots and tier texts, because a pin no longer reaches the charts. The set page (SGS-225) now draws every member's run, so the Units chart's upgrade rings (`chart-run-upgrade-dot`) and their fainter tier texts (`chart-run-upgrade-tier`) for non-active members, and the active member's filled dots, have no browser coverage until this ticket restores it on the set fixture.

## Scope

All edits are in `acceptance/aoe4-units-chart-upgrade-dots.spec.ts`; no production code, no `helpers.ts` change (use `createSetFixture(request, builds, client?)`, which SGS-225 adds there and which returns `{setId, memberIds, editSecret}`). Names used below are end states of SGS-223 and SGS-225 (neither is integrated): `runKey(position, key)` data keys (`m2:<key>` for position 2, bare for position 1), `chart-run-upgrade-dot` (`data-run`, `data-series`), `chart-run-upgrade-tier` (`data-run`), the member picker button `set-member` (`data-position`), and `?s=<setId>` opening a set with the first loaded member active.

Fixture. Build the fixture request bodies from the Knight/Longbow template the spec already loads by label (`listBuilds()` in `lib/aoe4-build-order/builds.ts`, converted as the other specs do), giving each member a distinct name and the duration the case needs; the same build run to two durations is the old full/short pair. Create each set once in a `beforeAll` with a `uniqueClient` key so saves have their own rate budget, and open it with `?s=` in a fresh page. Sets needed (the implementer may merge two cases onto one set when its members serve both): a pair whose durations differ with the longer one past the first longbowman upgrade; a pair whose active member ends before that upgrade (its duration derived in the spec from the longer member's own simulate reply, not typed in); a pair built from the same text, so one upgrade sits at the same point in both; a pair whose upgrade falls between two samples where the line rises (the existing rising-anchor text edit, applied to the member's saved text).

Cases to restore as set cases, each asserted on the Units chart with `data-run`/`data-series` for position 2 (and position 1 once the active member is switched):

- Rings on the member's line: with member 1 active, member 2's upgrades are `chart-run-upgrade-dot`s, one per upgrade marker of member 2's own run, each on that member's `m2:`-keyed line (distance to the path within the tolerance the spec already uses), white fill, stroke in the line's colour, a dash equal to the member line's dash and not `none`, radius larger than the active member's filled dot; the active member's `chart-upgrade-dot`s are filled in the line colour on the bare-key line; no filled dot belongs to member 2 and no ring to member 1.
- Active member switch (O1): after switching to member 2 through the picker, member 2's upgrades are filled `chart-upgrade-dot`s on its line, and member 1's upgrades are rings with `data-run` 1 on the bare-key line, with the ring dash of position 1's line (solid), so rings follow "not active", not position.
- A member that ends before the upgrade: the active member draws no filled dot for the upgrade while the longer non-active member still draws its rings.
- Rising line: an upgrade between two samples where the line rises is drawn on the line for the active member and for the non-active member.
- Hiding the series legend item removes both members' lines, every dot and every ring of that key; showing it brings them back. Hiding the `unit-tier` marker kind removes the vertical marker lines and leaves every dot and ring drawn.
- The Buildings view and the other charts draw no dots, rings or tier texts, and the Units view brings them back.
- Zoom: a window that excludes the upgrade drops the dots, rings and tier texts of both members, and a window that includes it brings them back.
- Same point: with two members built from the same text, the ring and the filled dot share each upgrade's position, the ring precedes the filled dot in the document and is larger.
- Tier texts: each ring has a `chart-run-upgrade-tier` text that names the tier of its ring (the same tier name function the filled dots' texts use), sits inside the plot, does not cover its ring's centre, and is fainter than every filled dot's tier text; at a shared point the ring's text and the filled dot's text do not overlap. Hiding the line, zooming past the upgrade and the Buildings view remove the ring texts, and undoing each brings them back.

The helpers inside the spec (`readDots`, `readTiers`, `tiersMatchDots`, `expectNoDots`, `expectNoTiers`, `expectNoDotsElsewhere`, `expectTiers`) keep working on the active member's dots: wherever SGS-223 left a selector or prefix there that names the pinned element (the pinned dot or tier test id, a `pinned:` series prefix, a `PINNED_*` constant), replace it with the run equivalent so the helpers serve rings, and delete any constant or helper left unused (`loadPinned`, `PINNED_*`). Cases already in the file that do not involve a pin keep their assertions.

Docs and tests made untrue: none. Searched `docs/`, `README.md`, `page-help.tsx` and the other acceptance specs for the upgrade-dot, tier-text and `pinned` names this file uses; the docs text is SGS-223's, and no other spec reads these helpers. SGS-229 and SGS-230 write their own spec files on the same fixture; this ticket edits none of theirs.

**Out of scope:** production code; `acceptance/helpers.ts` and `createSetFixture` itself; age-up marker, zoom and population-cap cases (SGS-229); line, legend, layout and help-modal cases (SGS-230); the compare table.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A set of two members run to different durations, opened by `?s=`, draws member 2's upgrade rings as `chart-run-upgrade-dot` elements on the `m2:`-keyed line: one per upgrade marker of that member's own run (counted from its simulate reply), each on the line, white fill, stroke in the line's colour, the member line's dash and larger than the active member's filled dot, while the active member's `chart-upgrade-dot`s sit on the bare-key line. The spec fails if a ring is drawn at the active member's upgrade times, off its own line, or with the active member's dash. These cases fail at the base (no set opens there).
- [ ] After switching the active member through the picker, the new active member's upgrades are filled `chart-upgrade-dot`s and the previous one's are `chart-run-upgrade-dot` rings on the bare-key line; the spec fails if rings stay with position 2 or filled dots stay with position 1 (the rejected position-based rule).
- [ ] With an active member that ends before the first upgrade and a longer non-active member, no filled dot is drawn for that upgrade and the non-active member's rings are all drawn; the spec fails if rings are dropped with the active member's absence.
- [ ] An upgrade between two samples where the line rises is on the line for both the active and the non-active member (spec reads the dot centre against the path in one evaluate).
- [ ] Hiding the series legend item removes both members' lines and all dots and rings of that key, showing it restores them; hiding the `unit-tier` marker kind removes its vertical lines and leaves every dot and ring; the Buildings view and every other chart draw no dot, ring or tier text, and the Units view restores them.
- [ ] A zoom window that excludes the upgrade drops every dot, ring and tier text, and a window that includes it restores them for both members, with the spec asserting the window against the upgrade time first.
- [ ] Two members built from the same text have each upgrade's ring and filled dot at one point, with the ring before the filled dot in the document and larger; the spec fails if the order or the sizes are swapped.
- [ ] Each ring's `chart-run-upgrade-tier` text names its tier by the same function as the filled texts, lies inside the plot, does not cover its ring, is fainter than every filled text, and does not overlap the filled dot's text at a shared point; hiding, zooming past the upgrade and the Buildings view remove the texts and undoing each restores them.
- [ ] Reads that compare layout values (dot centres against a path, text rectangles against the plot or each other) happen in one `evaluate` under `expect.poll` or `toPass`, as the file's existing helpers do.
- [ ] Every pre-existing case in the file that does not involve a pin keeps its assertions and passes; the file holds no reference to `chart-pinned-*` test ids, `pinned:` series keys or a `PINNED_*` constant, so a leftover is a type or reference failure when the spec runs.
- [ ] Typecheck passes and the file's cases pass when run alone with a single-file Playwright invocation.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-02 (review)

Source: reports/SGS-228-review-4.md; passed tips: none; bounced tip: a4b366d49d8277122bd75ef67c8ebb897e5a8885

### Findings

- acceptance/aoe4-units-chart-upgrade-dots.spec.ts:171-780: the per-item mutation record is incomplete (about 14 of about 70 items, no claim rows for test-name claims).

### Required fixes

- [ ] acceptance/aoe4-units-chart-upgrade-dots.spec.ts:171-780 - Complete the per-item mutation record: for every item `mutation-items.sh <checkout> origin/main` prints, and one claim row per claim of each added test's name, give a row (item `file:line`, claim words, a failing `file:line` that is an assertion checking that item or claim). Make each break in a `mutate-sgs-228` scratch, reset between breaks, and delete any assertion that no break can fail. Put the table in the new implementer report with the `at` hash of the tip.
