# SGS-278 review 6 (delta, rework 1)

- Ticket: SGS-278, Browse sets dialog. Branch `sgs-278-set-browser`, tip `8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15`, base `origin/main`.
- This is a delta review against the tip review 4 bounced, `3b7b223666fae44f315d4f114b1aa8aa57de5875`. The delta is the single commit `8ecb0aa`: 4 files, +7/-7.
- Scratch: `worktrees/review-sgs-278-set-browser`. Implementer report: `SGS-278-implementer-5.md`, read together with `SGS-278-implementer-3.md`.

## Required fixes from review 4

1. `set-browser-model.ts:5`: **landed**. The file imports `BUILD_SET_LIST_MAX_SCANNED` from `../../../lib/aoe4-build-order/build-set-list`, and ``TRUNCATED_NOTE = `Only the newest ${BUILD_SET_LIST_MAX_SCANNED} sets are searched.` `` is exactly the text the fix gave. The rendered text is unchanged ("Only the newest 500 sets are searched."), so spec `:328` still holds.
2. `set-browser.tsx:23`: **landed**.
   - The local `NAME_MAX_CHARS` is gone.
   - `build-set-list.ts:17` now exports `BUILD_SET_LIST_QUERY_MAX_CHARS = 100`. The schema at `:27` uses it in both the `.max` limit and its error message, and the message text is unchanged.
   - `set-browser.tsx:151` passes it as `maxLength`.
   - A grep finds no `QUERY_MAX_CHARS` or `NAME_MAX_CHARS` left anywhere else.
3. `build-set-client.ts:78` (text): **landed verbatim**.

The delta touches nothing else: there are no other hunks, and no test file changed between `3b7b223` and `8ecb0aa`.

## Blocking findings

1. `reports/SGS-278-implementer-5.md` (`## Mutation checks`) - test (text) - The record has no `at <sha> <hash>` line.
   - I ran `mutation-items.sh check <task checkout> origin/main SGS-278-implementer-3.md SGS-278-implementer-5.md` over every implementer report of the ticket. It printed: "No `at <sha> <hash>` line in the Mutation checks of .../SGS-278-implementer-5.md" (exit 1). The script reads the hash line only from the newest report.
   - The implementer ran the check with report 3 alone, which passes. That is not the call the record has to pass.
   - The record itself is current: the listing at `8ecb0aa` prints `at 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15 b3e931c7179fc856`, the same hash report 3 quotes. Only the line is missing.
   - Direction: in the next implementer report's `## Mutation checks`, add exactly this line: `` `mutation-items.sh` header line: `at 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15 b3e931c7179fc856` ``. Keep the facts report 5 states: no test file changed, no new break was run, and report 3's rows stand.
   - No code change is needed, and the tip stays `8ecb0aa`.

## Acceptance criteria

In delta mode I re-checked only the rework items. The ticket has no `(rework N)` or `(respec N)` criteria. Criteria 1-15 stand as review 4 passed them. The two rework items they touch:

- Criterion 10 (states, including the truncated note): **pass**. The note text is unchanged, and it is now built from the route's constant.
- Criterion 14 (typecheck and unit tests): **pass**.
  - `npx tsc --noEmit` is clean in the scratch.
  - The affected unit files pass: `set-browser-model.test.ts`, `build-set-client.test.ts` and `lib/aoe4-build-order/build-set-list*` (3 files, 120 tests).
  - The implementer's full `npm test` record is 4848 passed and 2 skipped (the accepted skips).

## Invariants touched

- A1-A3: **hold**. No simulation code changed.
- S1: **holds**. The new import is from `lib/aoe4-build-order/` into its own app's components.
- S3: **holds**. The name field's cap now comes from the route's own limit.
- The route's behavior and responses are unchanged: the constant was renamed and exported, with the same value and the same error text.

## Test bar across the branch

- `git diff origin/main...HEAD` on test paths covers the same 6 test files as review 4. The delta changes none of them, so no test was weakened or deleted.
- The `mutation-items.sh` listing hash `b3e931c7179fc856` matches report 3's record. Every item has a row (the check with report 3 printed nothing).
- The only problem the check found is the missing `at` line above.

## Lint

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones in both jscpd configs.
- The implementer reports that `npx next build` compiled with the value import of `build-set-list` in the client bundle. `build-set-list.ts` imports only zod, types, `build-sets`, `model` and `named-builds`, which client code already imports.

## UI inspection

Not run. The delta changes no rendered output: the `maxLength` value is the same, and so is the note text. Review 4's inspection stands.

## Bot reconciliation

REPO.md `reviewBot.cli` is empty and there is no `rulesFile`, so no bot ran.

## Non-blocking notes

- Review 4's notes stand. No new notes.

## Coverage

- Read: the full delta (`build-set-client.ts`, `set-browser-model.ts`, `set-browser.tsx`, `lib/aoe4-build-order/build-set-list.ts`) and the imports of `build-set-list.ts`.
- Searched the repo for remaining uses of the old constant names.
- Ran: lint, the affected unit tests, and `mutation-items.sh` (listing and check).
- Checklist: REPO.md AoE4 "copied constant" item, re-applied to the delta. It is now satisfied.
- Not run, as the role requires: the acceptance suite and spec files.

## Required fixes

- [ ] reports/SGS-278-implementer-5.md:`## Mutation checks` - (text) in the next implementer report's `## Mutation checks`, add exactly: `` `mutation-items.sh` header line: `at 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15 b3e931c7179fc856` ``, keeping report 5's statements that no test changed, no new break was run, and report 3's rows stand. Then confirm that `mutation-items.sh check <checkout> origin/main` with every implementer report of the ticket prints nothing. No code change.

## Verdict

verdict: REQUEST_CHANGES
tip: 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15
text-only: yes
