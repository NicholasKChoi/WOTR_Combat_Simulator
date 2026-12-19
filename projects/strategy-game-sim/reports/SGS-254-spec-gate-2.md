# SGS-254 spec gate (2)

Read at origin/main. Ticket lint: 0 errors, 2 warnings (sibling-overlap with SGS-253).

## Checks

- Grounded scope: `cli-format.ts` (`rejectionTally`, typed `kind: string` today), `optimize.ts` (`searchBuilds`, `onCandidate`, `SearchCandidate`, `SearchOutcome.stoppedBy` includes `'stopped'`, so the narrowing note is right), `template.ts` (`parseSearchTemplate`, `expandSearchTemplate`, `TemplateIssue`, `BUDGET_LIMITS`), `test-helpers.ts` (`templateOf`), `optimize.test.ts` (`vi.hoisted` plus `vi.mock('../simulate')` with an `engine.fail` throw) all exist as described. `loadGameData` is JSON-import based with no `node:*`, so it is browser-safe. The worker files are marked new.
- Contracts: protocol types, constants, and the `handleSearchStart` signature match `design/M17.md` Contracts. `SearchProgress.rejected` is typed `CandidateRejection['kind']` there, which the in-place narrowing of `rejectionTally` supports.
- Sibling overlap (lint warnings): SGS-253 names `cli-format.ts` and `ARCHITECTURE.md` only in a note saying it does not change them (its line 43). No edit conflict, so the two can run in parallel.
- Invariants: A1, A2 and A3 exist and their Paths match. No criterion contradicts them. The A3 criterion (clock affects only the message count) is testable.
- Risk standard is right. No `criticalPaths` symbol is changed. The handler only calls `searchBuilds`.
- Docs: no existing doc mentions `rejectionTally` or a Web Worker. The ARCHITECTURE and module-map rows are explicitly left to the mounting ticket (SGS-256 per the graph). No stale doc.
- Tests that depend on the change: the only `rejectionTally` test is the `cli-format.test.ts` case. A type-only narrowing leaves it unchanged, and the ticket says so.
- Input validation: the handler takes a typed in-process message. No new trust-boundary parsing.
- Throwaway work: SGS-255 re-exports `BEST_ROWS` from the protocol file, so it builds on this ticket and replaces nothing. Its Depends-on lists SGS-254.
- Rule exceptions: none added.

## Notes (non-blocking)

- Rejected-count criterion: the order check can only fail when at least two rejection kinds have different counts. An age constraint alone gives one kind. The test should first assert that the run yields two kinds with distinct counts, for example age and invalid, as the `best` criterion does for its tie.
- Throw criterion: "messages posted before the throw stay" is only observable if a progress was posted mid-run. The test should use a clock that advances and make the simulator throw after some candidates.
- Add `SGS-254` to `SGS-253`'s or the graph's note that they are independent, or leave as is. No dependency is needed.

## Verdict
verdict: READY
