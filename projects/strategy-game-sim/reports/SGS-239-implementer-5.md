# SGS-239 implementer report

- Ticket: SGS-239, branch `sgs-239-snapshot-cost-key-guard`, base `origin/main`
- Tip: ffd2b792849f3b9d65bcadf7ae28686ac3e6d50e (3 commits on main)
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-239-snapshot-cost-key-guard

## Files touched

- `data/aoe4-build-order/snapshot-source.mjs`: adds `SNAPSHOT_COST_KEYS` and `unknownCostKeys`; header updated.
- `data/aoe4-build-order/refresh-snapshot.mjs`: now exports `refreshSnapshot(args, fetchImpl, out)` returning `{ code, stdout, stderr }`; it validates args, guards after `filterEnglish`, and writes only on exit 0. The main guard only passes argv, prints and sets `process.exitCode`. Header documents exit 1.
- `lib/aoe4-build-order/data-schema.ts`: `entrySchema.costs` is `z.strictObject` with the seven keys, `total` required.
- `lib/aoe4-build-order/data.test.ts`: two new `rejects` rows (extra `oliveoil`, missing `total`) and a test that `unknownCostKeys(englishSnapshot)` is `[]`.
- `lib/aoe4-build-order/refresh-snapshot.test.ts` (new): `unknownCostKeys` and `refreshSnapshot` cases.
- `data/aoe4-build-order/README.md`, `docs/aoe4-build-order.md`: docs.

## Tests

- Targeted run (3 files): 74 passed.
- Full `npm test`: 3538 passed, 8 skipped (the skips existed before this ticket).
- Invariants encoded:
  - unknown cost keys are listed in kind, entry, key order with no dedupe;
  - all seven allowed keys are accepted;
  - the guard runs after the English filter;
  - a hit writes nothing and leaves the file byte-identical;
  - a clean run writes `source.patch` and the English entries in upstream order;
  - bad arguments make no fetch and no write.
- No acceptance spec file added or edited.
- No pre-existing test edited.
- Pinned outputs: none.
- Not a Bug ticket, so no regression-at-base run.

## Doc claims

- README table: "rewrites `aoe4world/english.json`, or exits 1 and writes nothing when an English entry has a cost key outside the allowed list". True in `refreshSnapshot` (the unknown-key branch returns before `writeFileSync`).
- README step 3: "Exit codes: 0 written; 1 usage error, or an English entry has a cost key outside `SNAPSHOT_COST_KEYS` ... one `unknown cost key <key> on <kind> <id>` line per hit and writes nothing." Same function; the format is pinned by the test.
- README step 5: "The data test fails on a cost key outside `SNAPSHOT_COST_KEYS`." True via `data.test.ts` ("uses only allowed cost keys on every entry").
- docs: "The refresh script and the data test reject an entry whose `costs` has a key outside food, wood, gold, stone, total, popcap and time, because the engine reads only food, wood, gold and stone; the runtime loader does not check it." The reading comes from `costOf` in `engine-common.ts` (described in the ticket Context; I did not re-read it).
- Headers in `refresh-snapshot.mjs` and `snapshot-source.mjs` match the code above.

## Mutation checks

`mutation-items.sh` at final tip: `at ffd2b792849f3b9d65bcadf7ae28686ac3e6d50e 3f6a582e56fbb42d`. The first table build was at `2e7aef8` (hash `275b6cb794a50e7e`). I then changed the test file, so I rebuilt the table and re-ran every break at the final tip.

The script did not list the two `rejects` rows in `data.test.ts`. I checked them anyway (S1 and S3).

The checks ran in the `mutate-sgs-239` scratch (removed afterwards). Provisioning was `link-node-modules.sh .` through `run.sh`. `tree-record.sh` on the task checkout before and after is identical: clean status listing (empty) and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.

Line numbers are in the final test file. Tests run: `refresh-snapshot.test.ts` and `data.test.ts`.

| item (file:line) | break | failing assertion |
|---|---|---|
| data.test.ts:61 test, all-keys-allowed on the shipped file | `snapshot-source.mjs`: filter flipped to keep allowed keys | data.test.ts:61 |
| data.test.ts:61, claim: `total` and `popcap` are not unknown on shipped data | remove `total`, then `popcap`, from the list | data.test.ts:61 (both) |
| data.test.ts rows 'an extra oliveoil cost key' (S1) | `z.strictObject` changed to `z.object` | data.test.ts:83 |
| data.test.ts rows 'an entry missing total' (S3) | `total: z.number().optional()` | data.test.ts:83 |
| refresh-snapshot.test.ts:48 empty for allowed keys or no `costs` | filter flipped; also `entry.costs ?? {}` changed to `entry.costs` | :49 (flip), :49 (no-costs case) |
| refresh-snapshot.test.ts:52 each of the 7 keys alone (7 rows) | filter flipped; `total` removed from list; `popcap` removed from list | :53 (all rows on flip; the `total` and `popcap` rows on removal) |
| refresh-snapshot.test.ts:56 order and no dedupe, assertion :64 | dedupe by key; reverse kind order (the rejected alternative); sort entries by id; sort keys | :64 each |
| claim rows of :56 (each claim has its own break) | "two kinds": kind reversal. "two extra keys on one entry": key sort. "not deduplicated": dedupe break | :64 each |
| refresh-snapshot.test.ts:84 test, assertions :90, :91, :92, :97 | write before guard (:97); filter flipped (:92, stderr list); raw-data guard (:90/:92) | :97, :92, :90 |
| refresh-snapshot.test.ts:100 test, assertion :105 | guard on raw upstream data before `filterEnglish` (the rejected alternative) | :105 |
| :100, no write on a clean run (:108) | `writeFileSync` removed | :108 |
| :100, `source.patch` from the argument (:109) | `patch: '0'` | :109 |
| :100, upstream order (:110) | sort English entries by id | :110 |
| refresh-snapshot.test.ts:115 row short sha | `{40}` changed to `{3,40}` | :122 |
| :116 row missing patch | `!patch` check removed | :122 |
| :117 row non-http patch source | `startsWith('http')` check removed | :122 |
| :118 row no arguments | `args.length > 0 &&` in front of the whole condition | :122 |
| usage test, no fetch (:124) | extra fetch before validation | :124 |
| usage test, file untouched (:125) | write before validation | :125 |

Not mutation-checked: the assertions on `stderr` and `stdout` content in the clean-run test (:106, :107) beyond the group-level breaks above. The main guard, which only prints and sets the exit code, has no test.

## Codegen, build, lint

- No codegen is set.
- `npx next build`: ok.
- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- Commits: ffd2b79 is the final tip.
- The README diff in the main checkout (an uncommitted local change) is not part of this work.

## Invariant check

- A1: upheld; no game number moved. The guard rejects an unknown cost key.
- A2, A3: untouched.

## Unverified assumptions

- None added. The ticket's existing ones stand: the zod `z.strictObject` behavior is exercised by the real schema in the data test, and the upstream cost keys are only imitated by the fake fetch.

## Defects fixed

- None found in changed code.

## Out-of-scope findings

- None.

## Verdict

verdict: needs_review
tip: ffd2b792849f3b9d65bcadf7ae28686ac3e6d50e
