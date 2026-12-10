# SGS-238 implementer report

- Ticket: SGS-238, branch `sgs-238-poll-key-only-member-series-reads`, tip `64b6c8cc9313d86b8556a92c197c0ea040f1d518`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-238-poll-key-only-member-series-reads` (created fresh from origin/main, so no own-commit check applied)

## Files touched

- `acceptance/aoe4-build-sets-compare.spec.ts`: in the `[[2, 'dashed'], [3, 'dotted']]` test, the two un-polled reads (`keys`, `present`) and the one-shot `owned` assertion are replaced by one `page.getByTestId(UNITS).evaluate` that reads the legend keys and the `path[data-series]` keys together and computes `owned`, wrapped in `expect.poll(..., { message: 'a key only member N has' }).toBeGreaterThan(0)`. `key` is `owned[0]` from the last poll attempt (the one that passed). All later assertions are unchanged.

## Tests

- Single-file acceptance command (in the task checkout, via run.sh): `npm run acceptance -- acceptance/aoe4-build-sets-compare.spec.ts --repeat-each=3`: 78 passed (the whole file three times in a row).
- Targeted: `--repeat-each=5 --grep 'a key only member'`: 10 passed (5 runs of each of the 2 tests).
- The polled condition keeps the same meaning: owned only by member `position` (present as `m<position>:<key>`, absent bare, absent as the other member's key). The key and path reads happen in one evaluate per attempt, per the repo lesson on layout reads.
- Pre-existing tests edited: none besides this test's read section; its other assertions are untouched.

## Doc claims

None added (no comments or docs).

## Mutation checks

`mutation-items.sh <checkout> origin/main` printed only `at 64b6c8cc9313d86b8556a92c197c0ea040f1d518 f82587e8d8be0347` and listed no items: the added lines in this test are not `expect(...)` lines or test names, so the script found no test, row, or assertion item (the `expect.poll(...).toBeGreaterThan(0)` is split over lines and the old `expect(owned.length...)` assertion was reworded into the poll). No scratch checkout was created and no breaks were run; `tree-record.sh` was not needed. This is a gap in the item list, not a verified mutation record. Reviewer note: the only assertion this change touches is the poll's `toBeGreaterThan(0)` and its message, which is the old assertion retargeted.

## Codegen, build, lint

- codegen: not set. build: not run (test-only change; no production code touched).
- lint (`npx tsc --noEmit && npm run lint:dup`): passed, 0 clones.
- `commands.unit` not run (test-only acceptance change, no unit code touched).

## Invariant check

No invariants apply (ticket Invariants: none); no production code changed.

## Unverified assumptions added

None.

## Defects fixed / Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 64b6c8cc9313d86b8556a92c197c0ea040f1d518
