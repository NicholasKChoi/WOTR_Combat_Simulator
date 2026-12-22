# SGS-268 spec gate (report 4)

Ticket: `tickets/SGS-268-wing-gating-grants.md`, risk high, depends on SGS-266. Re-check after Re-spec 1. `origin/main` is still af59624, the base report 2 read, so its code and snapshot findings stand.

Lint: no errors. The warnings are the `sibling-overlap` set (SGS-267, SGS-269 and SGS-270 share files with this ticket) and one `review-only` warning on the docs criterion (line 99).
- Sibling overlap: the edits are additive rows, fields and doc paragraphs, and the ticket already treats the `abbasid-data.test.ts` count conflict as mechanical. No Depends-on is needed.
- Review-only: the criterion is about doc text, which no test can run, so it may stay reviewer-confirmed.

## Report 2 gaps, now closed

- Grants-per-entry criterion: it now states the observable case, a Feudal `military-wing-2` completion moves the age to Castle and adds its camel riders at that same instant. The unobservable "follows the age advance" claim is gone, and Scope says the completion order is a docs statement only.
- English-unchanged criterion: it now rests on the unchanged English tests plus the loading test that English `GameData` has neither field. The base-versus-head comparison is dropped.
- Note from report 2: Scope now says the unit-upgrade conversion test builds its own `GameData` with an added `upgradeTargets` row.

## Checks

All 17 items hold; the re-spec changed only the three points above. The ticket names no test that already holds at the base. The hotspots each have a failing-test criterion:
- gate position (criterion 90)
- no reserve (91)
- gate wait (88)
- release at the completion instant (89)
- no supply check on grants (94)
- grant entry and count (95)
- load cycle, answered by the engine-provided spawn member (Scope)

## Notes

- The implementer should record the name of the new `EngineState` member, as Scope says.

## Verdict
verdict: READY
