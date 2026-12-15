# SGS-246 spec gate (report 2)

Read at origin/main 27aa0bb. No Depends-on. No scratch checkout was needed; I judged from file reads.

## Lint

`ticket-lint.py --graph --spec` exited 0 with four warnings.

- Three `sibling-overlap` warnings, with SGS-247 on `model.ts` and `schema.ts`, and with SGS-248 on `model.ts`. Judged under item 14: the siblings only import from those files or edit other sections, and no open ticket removes or replaces code this ticket extends. No gap.
- One `review-only` warning, on the docs criterion. It covers docs and comments, which no test can run, so the reviewer-confirmed form is allowed.

## Checks

1. **Grounded scope.** Every file and symbol I read exists at the base: `offerStep`, `offerReactions`, `offerSteps`, `runInstant`, `nextWake`, `waitingSteps`, `stepStuckWarning` and `finalStatus` in `simulate.ts`; `ADVANCE` in `step-annotations.ts`; `common` and `inRange` in `schema.ts`; `StepWait` in `model.ts`; `worstCaseStep`; and `textChars` at 0..100000.
2. **Testable criteria.** Every criterion on runnable code names a unit or acceptance test. The existing-tests list covers the StepTiming fixtures, the bound-table pin, the contract spec's pinned sets, the helpers status union, and the four `2.10.0` specs. I grepped `2.10.0` and found exactly those four specs, plus `openapi.json`. Nothing asserts the 100000 `textChars` value outside the schema test and the docs.
3. **Open questions.** None.
4. **Invariants.** A1, A2, A3 and S3 are named, and no criterion contradicts them.
5. **Contracts.** Names match design/M16.md Skip marker contract.
6. **Size.** The 170 LOC estimate is under the limit.
7. **Diagrams.** Present.
8. **Decisions.** Consistent with the design, which already states the last-offer-pass rule, the text bound and the wait accounting.
9. **On merge.** `none`.
10. **Risk.** `high` is right: it changes `offerSteps` and `nextWake`, which are criticalPaths symbols, and it changes a bound.
11. **Docs.** Every stale doc I grepped (`not-reached`, `step-stuck`, `2.10.0`, the 100,000 cap) is in Scope 9: the format, engine and UI docs, `page-help.tsx`, the lib README, `openapi.json`, and the code comments.
12. **Input validation.** One integer field added to the existing validator. No gap.
13. **Correct as written.** The offer, wake, wait-accounting and warning code matches the quoted behavior.
    - `runInstant` calls `offerSteps` twice around `applyDueEvents`.
    - `nextWake` has no skip wake yet.
    - `waitingSteps` filters on `armedAt !== null && startedAt === null`.
    - `ADVANCE` is `{not-reached 0, waiting 1, in-progress 2, completed 3}`.
    - The main loop runs `runInstant` at the final sample, so a skip due at exactly the duration lands. The ticket's "after the duration stays waiting" is consistent with that.
    - The `.reduce` that picks the least-advanced copy keeps the earlier copy on a tie, as the ticket says.
14. **No throwaway work.** No other ticket removes or replaces this code.
15. **Unverified assumptions.** `none` is correct: no external service, library or platform behavior is faked.
16. **Untested hotspots.** Each hotspot has a criterion naming a failing test:
    - the last-pass decision;
    - the exact `armedAt + N` wake;
    - starting wins;
    - the reserve release, with no negative resources;
    - wait accounting;
    - the preset deep-equal regression, which covers A3;
    - the `textChars` and saved-record bounds.
17. **Rule exceptions.** The ticket adds none.

## Notes

- The ticket does not say whether a skip due at exactly `durationSeconds` lands. The base loop runs the final instant, so it does, and the criterion "after the duration stays waiting" is consistent with that. The implementer needs no decision.
- Criterion 98 says "beyond the default run duration". The test should read the duration from the same source the preset loop uses, not hard-code it.

## Verdict
verdict: READY
