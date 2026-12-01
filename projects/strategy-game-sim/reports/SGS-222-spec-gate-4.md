# SGS-222 spec gate (round 4)

Read at origin/main. The ticket lint gave two sibling-overlap warnings against SGS-221 (`ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`). They are not real overlaps. SGS-222 names both files only to say it does not edit them. SGS-221 owns no code that SGS-222 touches, so the two can run in parallel.

## Round 2 gaps, now closed

- The lint criterion names REPO.md `commands.lint` (`npx tsc --noEmit && npm run lint:dup`). REPO.md line 22 confirms this command, and line 131 confirms the root has no `lint` script.
- The 400 rule keys on the status code and has its own criterion. `readOutcome` at the base returns `rejected` for a 400 with a parseable non-empty `issues` body, and `failed` with `status: 400` otherwise. Both outcomes carry the status, so the controller can cache on it. The ticket says `readOutcome` is exported.
- An `onChange` suppression criterion exists.

## Notes

- `settledFields` takes a string duration, so the implementer converts with `String(durationSeconds)`. `durationError` rejects 1.5, NaN and out-of-bounds values.
- Names the ticket quotes (`createAutoRunController`, `AutoRunDeps`, `settledFields`, `durationError`, `readOutcome`, `readRejection`, `use-auto-run.ts` effect-creation pattern) all exist at the base. design/M14.md Contracts lists `use-set-runs.ts` and `useSetRuns`. `RunPosition` is not yet in code, and the ticket declares its own `1 | 2 | 3` union.
- Risk standard is right. No `criticalPaths` or `strongModelTriggers` item applies. Item 16 does not apply.
- The Unverified assumption (an aborted fetch never resolves into an applied result) is listed and matches the sequence-based staleness rule. No open questions, dependencies or diagram gaps. `On merge: none` is valid.
- Docs: no stale doc found for the exported helpers.

## Verdict

verdict: READY
