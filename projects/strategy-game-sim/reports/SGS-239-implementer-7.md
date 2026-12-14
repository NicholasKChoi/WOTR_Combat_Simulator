# SGS-239 implementer report (rework 1)

- Ticket: SGS-239, branch `sgs-239-snapshot-cost-key-guard`, base `origin/main`
- Tip: 4c809df868be15822c1b692315930e1a5572778c (one commit on top of ffd2b79)
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-239-snapshot-cost-key-guard
- The checkout had no `origin/<branch>` ref before the `checkout.sh task` call, so no own-commit check applied. The call reused the checkout at ffd2b79.

## Files touched

- `docs/aoe4-build-order.md`: the "Game data snapshot" sentence replaced with the exact text the ticket gave.
- `lib/aoe4-build-order/refresh-snapshot.test.ts`:
  - Added `expect(readFileSync(out, 'utf8')).not.toBe('previous contents\n')` before the `JSON.parse`.
  - Split the clean-run test. The fixture's non-English entry (`fr-only`) now carries allowed keys only, so dropping `filterEnglish` fails at the units-order assertion (:111).
  - Added a test, "does not refuse an extra cost key on an entry of another civ", that holds the `oliveoil` entry on `fr`.

## Rework checklist

- [x] docs/aoe4-build-order.md:94: replaced verbatim.
- [x] :91, :106, :107, :111 (now :112 for buildings), :123 (now :133): breaks recorded below, each failing its own line.
- [x] :108: the `not.toBe` assertion was added. Removing `writeFileSync` fails it at :108. The file stays `'previous contents\n'` and the assertion fails there.
- [x] :100: claim row for "writes the English entries" added; the break fails :111.
- [x] :90: break recorded below.

## Tests

- `npm test`: 3539 passed, 8 skipped. The 8 skips existed before this ticket.
- `npx tsc --noEmit && npm run lint:dup`: clean. I did not rerun `npx next build`: this pass changed only a test file and a doc, and the earlier pass built clean.
- No acceptance spec added or edited.
- Pre-existing tests edited: none. The clean-run test in the new `refresh-snapshot.test.ts` was reshaped. It is this ticket's own file.
- Pinned outputs: none.
- Not a Bug ticket.

## Doc claims

- docs/aoe4-build-order.md: "The refresh script and the data test reject an entry whose `costs` has a key outside food, wood, gold, stone, total, popcap and time, because the engine pays only food, wood, gold and stone, so a new resource cost would go unpaid; the runtime loader does not check it." This is the ticket's exact text. It rests on `costOf` in `engine-common.ts`, which loops over four resources, and on `refreshSnapshot` and `data-schema.ts` for the rejection. `loadGameData` has no cost-key check.

## Mutation checks

`mutation-items.sh` at final tip: `at 4c809df868be15822c1b692315930e1a5572778c 52fe645557210a73`.

The checks ran in the `mutate-sgs-239` scratch, now removed. Provisioning was `link-node-modules.sh .` through `run.sh`. `tree-record.sh` on the task checkout before and after is identical: empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.

Every break edited `data/aoe4-build-order/refresh-snapshot.mjs` in the scratch. A script (`/tmp/claude-1000/implementer-sgs-239/mut7.py`) applied each break, ran `refresh-snapshot.test.ts`, and reset the file. All 18 breaks failed. The failing lines are the item's own, as the table shows.

| item (file:line) | break | failing assertion |
|---|---|---|
| refresh-snapshot.test.ts:90 `code` is 1 on a hit | hit path returns `code: 0` | :90 |
| :91 `stdout` empty on a hit | hit path returns `stdout: ['wrote x']` | :91 |
| :92 stderr lines per hit | the earlier pass's filter and guard-order breaks; this pass's code change is none | :92 (recorded in implementer-5) |
| :97 file untouched on a hit | write before the guard; write inside the hit branch | :97 (both) |
| :105 `code` is 0 on a clean run | clean path returns `code: 1` (rerun in a second scratch with the same provisioning, reset and removed afterwards; the task checkout's `tree-record.sh` hash is still `6d9b3f28...`) | :105 (and :120 in the other-civ test) |
| :106 `stderr` empty on a clean run | clean path returns `stderr: ['x']` | :106 |
| :107 `wrote` line counts the English entries | count the units before the English filter (+1 unit) | :107 |
| :108 file differs from the prior contents | remove `writeFileSync` | :108 |
| :110 `source.patch` from the argument | `patch: '0'` | :110 |
| :111 units are the English entries, in upstream order | claim row "writes the English entries": the file written holds the unfiltered units, while the guard and the count use the filtered ones; also sort English entries by id | :111 (both) |
| :112 buildings content | buildings ids altered at write | :112 |
| :120 clean run with an extra key on another civ returns 0 | guard on raw data before the filter | :120 |
| :121 other-civ entry is dropped from the written units | write the unfiltered units; remove `writeFileSync` | :121 (both) |
| :125 row short sha | `{40}` to `{3,40}` | :132 |
| :126 row missing patch | `!patch` check removed | :132 |
| :127 row non-http source | `startsWith('http')` check removed | :132 |
| :128 row no arguments | args check was not changed in this pass; recorded earlier | :132 (implementer-5) |
| :132, :133 usage code and text | change `USAGE` text | :133 |
| :134 no fetch before validation | fetch before validation | :134 |
| :135 no write before validation | write before validation | :135 |

The unknownCostKeys items (:48 to :64) and the `data.test.ts` items (:60, :61, and the two `rejects` rows) have the same text and line numbers as in the earlier pass and were not re-broken; their records are in the implementer-5 report. The `data.test.ts` hunk is identical in both.

## Invariant check

- A1: upheld; this pass changed a test file and one doc sentence only. A2 and A3: untouched.

## Unverified assumptions

- None added.

## Defects fixed

- None found in changed code.

## Out-of-scope findings

- A stale `/tmp/claude-1000/implementer-sgs-239/mut.py` from an earlier run was left in the scratch directory. I left it alone and used `mut7.py`.

## Verdict

verdict: needs_review
tip: 4c809df868be15822c1b692315930e1a5572778c
