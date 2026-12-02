# SGS-231 spec gate (report 6)

Read at origin/main after `git fetch`. `ticket-lint.py` printed no errors and no warnings (exit 0).

This is a re-check of re-spec 2. The only change since report 4 is acceptance criterion 5, and I judged that change. I did not repeat report 4's probe, and I rely on its findings, which the ticket's Scope and criteria 1-4 still match unchanged.

- Gate 4's one gap is closed. Criterion 5 now names the single exception, the `second?.depletedAt` null assertion that leaves the first-gold-deposit test for the new second-deposit test. Every other pre-existing assertion is unchanged. That agrees with Scope, so an implementer can satisfy both.
- The criterion is testable. The run of `builds.test.ts` passes. "The diff touches no file other than `builds.test.ts`" is a reviewer-checked diff property of a tests-only change. It states no runnable behavior, so it is not a gap.
- Gate 4's other items (1-4, 6-17) hold, since the edit touched nothing they cover.
  - Risk `standard` is right for a tests-only change.
  - `Unverified assumptions: none` is right.
  - The ticket adds no exception clause to any rule.
  - Docs: the claim that no doc is made untrue holds.

## Notes
- Criterion 1's clause "every check runs, not skips, on every build its rule selects" is true by construction of `it.runIf`. Criterion 2's per-build table is the real check.
- The Scope also edits a pre-existing assertion by moving it. It stays Chore because the change is test code only and the moved assertion is still enforced for the same builds.

## Verdict
verdict: READY
