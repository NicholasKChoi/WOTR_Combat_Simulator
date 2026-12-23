# SGS-278 implementer 5 (Rework 1)

- Ticket SGS-278, branch `sgs-278-set-browser`, tip `8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15` (on top of 3b7b223), checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-278-set-browser`.
- `checkout.sh task` reused the checkout at the same tip; the checkout had no `origin/sgs-278-set-browser` ref, so no own-commit check applied.

## Files touched
- `lib/aoe4-build-order/build-set-list.ts`: `QUERY_MAX_CHARS` renamed and exported as `BUILD_SET_LIST_QUERY_MAX_CHARS` (schema uses it unchanged).
- `components/apps/aoe4-build-order/set-browser-model.ts`: imports `BUILD_SET_LIST_MAX_SCANNED`; `TRUNCATED_NOTE` is built from it.
- `components/apps/aoe4-build-order/set-browser.tsx`: local `NAME_MAX_CHARS` dropped; name field `maxLength` is `BUILD_SET_LIST_QUERY_MAX_CHARS`.
- `components/apps/aoe4-build-order/build-set-client.ts`: comment at :78 replaced with the exact text given.

## Rework checklist
- [x] set-browser-model.ts:5 TRUNCATED_NOTE from `BUILD_SET_LIST_MAX_SCANNED`
- [x] set-browser.tsx:23 `NAME_MAX_CHARS` dropped, `BUILD_SET_LIST_QUERY_MAX_CHARS` exported and used as `maxLength`
- [x] build-set-client.ts:78 comment replaced verbatim

## Tests
- `npm test`: 145 files passed, 1 skipped; 4848 tests passed, 2 skipped (accepted live-Blob skips).
- No test, row or assertion was added or edited. Rendered note text is unchanged ("Only the newest 500 sets are searched."), so the existing spec assertion and unit tests still hold. Acceptance spec not run this pass (unchanged; acceptance-test's).
- Pre-existing tests edited: none.

## Doc claims
- Comment `build-set-client.ts:listResponseSchema`: "Typed against the server's interface, so a parsed shape that does not fit it is a type error here; a field the schema checks that the interface lacks is not." Text supplied verbatim by review (probed by it with tsc).

## Mutation checks
- `mutation-items.sh` header line: `at 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15 b3e931c7179fc856`
- No test items changed since the recorded run; `mutation-items.sh check <checkout> origin/main SGS-278-implementer-3.md` at tip 8ecb0aa printed nothing (exit 0). The existing rows and their recorded breaks stand; no new break was run because no test file changed.
- No scratch checkout was created, so no `tree-record.py` pair applies.

## Codegen, build, lint
- Codegen: not set. `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones. `npx next build`: compiled, `/apps/aoe4-build-order` SSG (a value import of `build-set-list` into the client bundle builds).

## Invariant check
- A1, A2, A3, S1, S3 upheld: no simulation code touched; route behavior and responses unchanged (constant renamed and exported only).

## Unverified assumptions added
- None.

## Defects fixed / out-of-scope findings
- None beyond the three required fixes.

## Verdict

verdict: needs_review
tip: 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15
