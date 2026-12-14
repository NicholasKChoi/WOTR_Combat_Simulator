# SGS-240 spec gate, pass 2

Base `origin/main` (fetched). Dependency SGS-239 is a draft and has no branch yet, so I read its ticket instead of its tip. The ticket lint reported no errors and one warning: `sibling-overlap` with SGS-241 on `english.json`.

## Notes

- Lint warning `sibling-overlap`: SGS-241 names `english.json` only to read `source.patch` in acceptance specs. It never writes the file, so the two tickets can run in parallel. SGS-241's specs read the patch from the file, so they hold on either snapshot.
- Items 1, 2 (apart from the gaps below), 3 to 9, 11, 12, 14, 15 and 17 are clean.
  - The test name, the `source` key list, the counts `[43, 30, 69, 11]` and the README structure all match the base.
  - SGS-239's tests, which this ticket relies on, are specified in SGS-239 itself.
  - The design analyzes the `classes` change (design/M15.md lines 27 to 40). It finds that no selector names the removed or added classes.
  - A search for `17.0`, `12182` and `e89f01e` finds the old patch and commit only in `english.json`. The `17.0` hits elsewhere are package-lock versions and an OpenAPI number.
- Item 16, hotspot 1: the decision "17.1 moves no simulated result" is the point of this ticket. `markers.ts` reads `classes` for `economic_upgrade` and `scar_unit_upgrade`. `landmarks.ts` and the effect selectors in `effects.ts` also read `classes`. The ticket expects `classes` to change on monk-3 and arrowslits-2, so this is a changed field the simulator does read.
- Item 16, hotspot 2: the data pin in `data.acceptance.test.ts` is a test and will fail at the base. That one is covered.

## Spec gaps

- Acceptance criteria 3 and 5 / Scope "Record the changed entries" (item 16, high risk) - The claim "no simulated timing moves" rests on two things only. One is the implementer's report listing changed entries, which a reviewer reads. The other is `npm test`, whose `builds.test.ts` bars are production floors, a cap on floating resources and zero warnings. Those are thresholds, not timings. A change to a field the simulator reads, such as the `classes` change on monk-3 or arrowslits-2 through `markers.ts` or an effect selector, could shift a result and still pass them. Ticket and design both say prebuilt builds carry no measured timings, so no committed test would catch it. An implementer would have to guess how to prove "no timing moves". Proposed fix: add a testable criterion with an exact rule. For every prebuilt build in `data/aoe4-build-order/builds` and for every one of the two changed techs (monk-3, arrowslits-2) and the changed `classes` entries, `simulateBuildOrder` output at base and at tip is compared. Either the implementer runs the comparison and records the equality in the report, or the ticket adds a data test that asserts the effect-selector and marker outcome of the changed entries. This test must fail if a class that `markers.ts`, `landmarks.ts` or an effect selector reads is added or removed. Also say which of these fails the ticket as a spec gap.
- Acceptance criterion 3 (item 2) - "a field outside that list is either one the simulator demonstrably never reads (with the search that shows it) or a spec gap" can only be met by a reviewer reading the report. Proposed fix: state the rule as a computed set. The changed `(kind, id, field)` set between the base file and the regenerated file equals the design's list, and any field outside it stops the ticket. Say that `classes` is a field the simulator reads, so its changes are covered by the comparison in the gap above, not by "never reads".
- Scope README bullet and Acceptance criterion 6 (item 11) - README "Refreshing the snapshot" step 5 will say to update the patch statement on each refresh. The new exact pins in `data.acceptance.test.ts` (`source.patch`, `source.commit`) also go stale at every refresh. The ticket never says to update them, so the next refresher will meet a failing test with no instruction. Fix: the step 5 addition must also name the `data.acceptance.test.ts` pins of `source.patch` and `source.commit` as updated with each refresh, and a criterion states that the README says so. [mechanical]
- Scope "Instead of README step 4" (item 11, one report) - README step 4 (the `curl`/`jq` diff) remains in the README as the documented step, and `check-freshness.mjs` is described under "Checking for staleness". The ticket only says the implementer skips step 4 and never says whether the README should point at `check-freshness.mjs` as the equivalent. This is not blocking, but the ticket should say step 4 stays unchanged. Fix: add to Scope "README step 4 stays as written", so an implementer does not rewrite it. [mechanical]

## Verdict

verdict: NEEDS_SPEC
gaps: 4 owner=0 mechanical=2
