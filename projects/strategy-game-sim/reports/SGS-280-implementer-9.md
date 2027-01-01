# SGS-280 implementer report (Rework 1)

- Ticket: SGS-280, "Add the guide file format, the guide comparison and circularity check, and the ENG 1TC guide"
- Branch: `sgs-280-guide-format-and-comparison`, one new commit on `df7dabb944badccdea2cbb7e9f49133df1d44139`
- Tip: `f2cbd33debf72fdc26e5039840905e81ecdb942e`
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-280-guide-format-and-comparison`
- Own-commit check: skipped as common.md allows. The checkout has no `origin/<branch>` ref, and the tip was df7dabb before and after the call.

## Required fix

- [x] `lib/aoe4-build-order/guides/guide-schema.ts:5`: now `const MAX_AT_SECONDS = SIM_INPUT_BOUNDS.durationSeconds.max;`, with `SIM_INPUT_BOUNDS` imported from `../schema` beside `buildOrderShape`. The 3600 and 3601 test rows are unchanged. The box is ticked in the ticket.

The review's non-blocking notes were left alone.

## Files touched

- `lib/aoe4-build-order/guides/guide-schema.ts`: the import line and the constant. Nothing else changed in this pass.

## Tests

- `lib/aoe4-build-order/guides` (three files): 119 passed, 0 failed.
- `npm test`: 5114 passed, 2 skipped; 153 files passed, 1 skipped. The counts match the previous pass, and the skip count matches the live Blob store skip that `REPO.md` Tooling gaps accepts.
- No test was added or edited in this pass, and no acceptance spec was added or edited.
- Invariant encoded by the two rows on this line: a checkpoint's `at` may equal the longest run and may not pass it.

## Doc claims

None added or changed in this pass. Those in `SGS-280-implementer-7.md` are unaffected: the bound is still 3600.

## Pinned outputs

None.

## Mutation checks

`at f2cbd33debf72fdc26e5039840905e81ecdb942e 514f94b2d69c0c99`

The hash equals the one in `SGS-280-implementer-7.md`, because no test file changed. That report's table still covers every item, and its source line numbers still hold, since the edit kept the line count. I re-ran only the two rows that exercise the changed line; the other rows were not re-run.

| item | break | failing line |
|---|---|---|
| lib/aoe4-build-order/guides/guide-schema.test.ts:38 | `guide-schema.ts:5`, the limit is one second lower: `SIM_INPUT_BOUNDS.durationSeconds.max - 1` | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:58 | `guide-schema.ts:5`, another, larger bound is read: `SIM_INPUT_BOUNDS.textChars.max` | guide-schema.test.ts:68 |

- Each break failed exactly one test, the row named, and 34 passed. Unbroken, all 35 passed in the scratch.
- The breaks ran in the `mutate-SGS-280` scratch, provisioned with `bash <state dir>/bin/link-node-modules.sh .`. Each was reset with `git checkout -- <file>` and `git diff --exit-code`. The scratch is removed.
- `tree-record.py` on the task checkout, before and after: empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.

## Codegen, build, lint

- Codegen: none is configured.
- Build (`link-node-modules.sh` then `npx next build`): passed.
- Lint (`npx tsc --noEmit && npm run lint:dup`): passed, 0 clones in both configs.
- Build, lint and the full suite ran on the edited file just before the commit; the commit holds that same content.

## Invariant check

- A1: no game number is added. One duplicated limit is gone.
- A2, A3: the engine and the comparison are unchanged.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds

Only the duplicated limit above. It had the same value as the shared bound, so behavior does not change.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: f2cbd33debf72fdc26e5039840905e81ecdb942e
