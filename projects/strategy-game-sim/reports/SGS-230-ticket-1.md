# SGS-230 ticket report 1

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-230-set-lines-legend-specs.md`

## Summary

"Member lines, run legend, tooltip and layout specs on the set fixture". Type Feature (test-only acceptance coverage, as launched), component aoe4-build-order, Milestone M14, criteria M14.2 and M14.4, Risk low, no business logic (about 14 acceptance cases across five spec files, all under `acceptance/`). It restores what SGS-223 deleted, on `createSetFixture`:

- `acceptance/aoe4-build-sets-compare.spec.ts` gets new describes: solid, `6 4` and `2 3` dashes in one stroke colour; one series legend item per bare key that toggles every member's line; the dashed or dotted swatch for a key only a later member has; the run legend (2+ drawn runs, none for 1 member, none when collapsed); the tooltip rule (every drawn run's line by its line name, bare name for 1 member); the union x axis with a gap where a shorter member ends; axis labels clear at 1280 px with 3 members.
- `acceptance/aoe4-chart-views.spec.ts`: same offset in Buildings view, Villagers view per member, a building only a later member has.
- `acceptance/aoe4-chart-layout.spec.ts`: the reorder case with member lines.
- `acceptance/aoe4-gathered-resources.spec.ts`: the overlay half.
- `acceptance/aoe4-help-modal.spec.ts`: two tests move from the pin to the set fixture. They assert the run legend, a non-active member's ring and the Charts section words.

The line-name suffix applies only with 2+ drawn runs (designer answer, design/M14.md). The tooltip criterion follows owner answer O1: every drawn run's line is listed by its line name. Dashes use the design's literals and the spec does not import `runKey` or `RUN_STROKE_DASH`. The shared helper module is not edited, so helper edits by sibling tickets cannot conflict.

## Dependencies and overlap

- Depends on SGS-225 (creates `createSetFixture` and `aoe4-build-sets-compare.spec.ts`) and SGS-227 (it also adds describes to the compare spec and edits `aoe4-help-modal.spec.ts` and its pin steps). SGS-227 is the sibling-overlap dependency you asked for.
- The lint error `Depends on SGS-227, which has no graph row` is the only one left. It clears when the manager adds the SGS-227 row. SGS-227's ticket file did not exist when I wrote this, so I did not read its Scope. The help-modal Scope line says to keep whatever SGS-227 did to the pin steps.
- With SGS-228 (upgrade dots) and SGS-229 (zoom, markers, pop-cap): no shared spec file. SGS-228 and SGS-230 would have shared the helper module had I edited it; I do not. SGS-226 edits `aoe4-build-sets.spec.ts`, which I do not touch.

## Open questions

none.

## Notes

- Unit and acceptance search: no unit test and no other acceptance spec depends on the new cases, since this only adds tests. The two help-modal tests change setup only. No doc or comment names these spec files.
- Self-check, spec-gate items 1-15 and 17 (low ticket):
  1 ok (all five spec files exist at `origin/main`; the compare spec is new in SGS-225 and the ticket says so).
  2 ok (criteria are runnable and name cases; no line numbers, counts or searches; existing-test rule stated).
  3 ok (no questions).
  4 ok (`Invariants: none`; Scope is `acceptance/**` only and lint passes).
  5 ok (contract names match design/M14.md and SGS-223/SGS-225 end states).
  6 ok (SGS-225 and SGS-227 stated; no business logic).
  7 ok (no diagram trigger).
  8 ok (follows owner O1 and the designer's line-name answer).
  9 ok (`none`).
  10 ok (low: test-only, one component, no public surface).
  11 ok (docs search found none).
  12 n/a.
  13 ok (each case is absent at the base, where `?s=` opens no set; Type Feature with Milestone M14).
  14 ok (no code another ticket removes: SGS-223 already deleted the pinned cases, and SGS-227 deletes only the pin-compare spec, which I do not touch).
  15 ok (`none`: the specs run the real page).
  17 ok (no stated rule needs an exception).
- Not run: no scratch checkout; no criterion names a command to execute.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-230-set-lines-legend-specs.md
risk: low
questions: 0
