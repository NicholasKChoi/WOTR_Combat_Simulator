# SGS-232 spec-gate, report 6

Ticket `tickets/SGS-232-eng-1tc-sheep-run-out-idle-villagers.md` (Re-spec 1), base `origin/main`, Risk standard. `ticket-lint.py` printed no errors or warnings.

## Notes

- The re-spec closes the two gaps in `reports/SGS-232-review-4.md`. The triggers test takes the form review proposed: a sheep-only-finite run, probe-backed, with the gold reaction as the one difference. The house-gate 1090 s row is deleted. The "through 1800 s" name has a required mutation row.
- Base reads confirm what the ticket quotes. `builds.test.ts` has the `sheep gatherers move off at run-out` predicate and an `it.runIf` sheep check at 1800 s. `simulate-triggers.test.ts` has `keeps every ENG 1TC start time`. `simulate-house-gate.test.ts` has the 1060 and 1090 s rows and the cap-instant table.
- Docs: a grep of `docs/`, `data/` and the README finds only the two named docs that would go stale. The other "first reaction step" statements (`data/aoe4-build-order/README.md` lines 86 and 175, `docs/aoe4-build-order-ui.md` line 262) stay true, because the sheep reaction is appended after the gold reaction.
- The Scope sentences about the "branch tip" are process history in a ticket file, which may carry it. None of it may reach code, comments or the PR body.

## Checks

1. Grounded scope: every named file and test exists, or is new.
2. Testable criteria: pass. The 1800 s horizon criterion has a concrete mutation. The remaining pinned values are expected-value edits under Scope's rule, not stale counts.
3. Open questions: none.
4. Invariants: A1 to A3 named, and no criterion contradicts them.
5. Contracts: nothing new.
6. Size: about 60 LOC, data only.
7. Diagrams: none required.
8. Decisions: no conflict.
9. On merge: `none`.
10. Risk: standard holds. It is a data change with no `criticalPaths` symbol.
11. Docs: covered, as above.
12. Input validation: not applicable.
13. Correct as written: pass.
14. No throwaway work: no overlap found.
15. Unverified assumptions: `none` is right, because no external service is involved.
16. Untested hotspots: not applicable at standard risk.
17. Rule exceptions: none added.

## Verdict

verdict: READY
