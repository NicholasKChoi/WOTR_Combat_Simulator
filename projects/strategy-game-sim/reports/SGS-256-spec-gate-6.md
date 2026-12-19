# SGS-256 spec gate (report 6)

Read at origin/main after `git fetch`. SGS-255 is spec_ready with no integrated branch, so its ticket Scope stands in as the dependency end state. `ticket-lint.py` printed no errors and no warnings.

The only change since report 4 is re-spec 2: the append-path criterion now requires the set read back from the route to keep its name, and the worker-run criterion notes the in-flight test must guarantee an in-flight reading. That closes the one open gap in report 4 (a wrong name in the set PUT would have passed).

Re-spot-checked at origin/main:

- `failureOf` and `NamedSaveFailure` exist in `named-build-client.ts` without `status`, so the additive field is real. `remember` in `save-build.tsx` is not exported, as the ticket says.
- `page-help.tsx` line 74 still reads "The two editor views", so the doc and help edits are needed.
- `SAVED_NAME_MAX_CHARS` and `BUILD_SET_MAX_MEMBERS` are the lib constants the ticket imports.
- Every other item holds as in report 4: grounded scope, observable criteria, no open questions, invariants, contracts, size, diagram, decisions, On merge form, risk `high`, docs list, input validation (no new trust-boundary input), unverified assumptions, no overlapping ticket, no new rule exceptions.
- High-risk hotspots each have a failing-test criterion: the busy guard (Apply and Add to set), the set PUT (order, name unchanged, revision recorded), the stored edit key, the fresh New set form, and the failure paths.

## Notes

- The "budget-20 search lasts more than one progress interval" assumption can be flaky if the dev worker is much faster than measured. The implementer should pick a budget or template that guarantees an in-flight reading and not weaken the strictly-between check.
- The set form lives in the run-bar form, outside the view branches, so it stays visible and focusable while the Search view shows.

## Verdict
verdict: READY
