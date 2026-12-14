# SGS-239 review 6

- Branch `sgs-239-snapshot-cost-key-guard`, tip ffd2b792849f3b9d65bcadf7ae28686ac3e6d50e, base `origin/main` (not stacked). Full review (first review of this ticket).
- Scratch: `worktrees/review-sgs-239-snapshot-cost-key-guard` (removed after this report).
- `mutation-items.sh` over `origin/main..HEAD`: `at ffd2b792849f3b9d65bcadf7ae28686ac3e6d50e 3f6a582e56fbb42d`, the same as the hash in implementer-5's Mutation checks. No acceptance-test report exists, so I checked the rows one by one.

## Blocking findings

1. `docs/aoe4-build-order.md:94-96` - contract (text) - The sentence says "because the engine reads only food, wood, gold and stone". The engine also reads `costs.popcap` (`simulate.ts:374`, `:393`, `:419`, `:624`, `:688`, `:886`) and `costs.time` (`simulate.ts:475`, `:641`, `houses.ts:48`). Only the payment, `costOf` in `engine-common.ts:23-28` over `RESOURCE_KINDS` (`model.ts:25`), is limited to those four. As written, the sentence says the engine ignores popcap and time, which is false. The implementer's Doc claims list says this sentence was not checked against the code. Direction: replace the sentence with exactly:
   "The refresh script and the data test reject an entry whose `costs` has a key outside food, wood, gold, stone, total, popcap and time, because the engine pays only food, wood, gold and stone, so a new resource cost would go unpaid; the runtime loader does not check it."
   Facts kept: the refresh script and the data test both reject; the seven allowed keys; the reason is what the engine reads; the runtime loader does not check.
2. `lib/aoe4-build-order/refresh-snapshot.test.ts:91`, `:106`, `:107`, `:111`, `:123` - test - Each of these is an assertion item from `mutation-items.sh` that has no row in any implementer report's Mutation checks. The report says outright that `:106` and `:107` were "not mutation-checked". `:91` (stdout empty on refusal), `:111` (buildings `['house']`) and `:123` (the usage line text) appear in no row. An item with no row is blocking. Direction: give each its own failing break and record it:
   - `:91`: in `refresh-snapshot.mjs`, return the `wrote ...` line in `stdout` on the hit path.
   - `:106`: push an extra stderr line on the clean path.
   - `:107`: count the entries before `filterEnglish` in the `wrote` line, so it reads 3 units instead of 2.
   - `:111`: write `snapshot.buildings` as `[]` (or drop its English filter while adding a non-English building to the fixture).
   - `:123`: change the `USAGE` text.
3. `lib/aoe4-build-order/refresh-snapshot.test.ts:108` - test - The row ":100, no write on a clean run (:108)" names `:108`, `const written = JSON.parse(readFileSync(out, 'utf8'))`. That line is not an assertion. With `writeFileSync` removed, `JSON.parse('previous contents\n')` throws there, which is a setup error. So no assertion checks the test name's "writes" claim, or criterion 4's "a test fails if ... a clean run does not write". Direction: add `expect(readFileSync(out, 'utf8')).not.toBe('previous contents\n')` before the parse. Precondition: `beforeEach` writes `'previous contents\n'` to `out`. Before the action the file holds that string; after a clean run it holds the snapshot JSON. Record that the new assertion fails when `writeFileSync` is removed from `refresh-snapshot.mjs` (`writeFileSync(out, ...)` line).
4. `lib/aoe4-build-order/refresh-snapshot.test.ts:100` - test - The test name claims "writes the English entries", and no claim row covers it. Of the recorded breaks, the raw-data guard covers "ignoring extra keys on other civs" (`:105`) and the id sort covers "upstream order" (`:110`). None drops the English filter. Direction: add a claim row for the break "remove `filterEnglish` from the kind loop in `refresh-snapshot.mjs`, keep the guard after it". The `fr-only` entry then appears in `units`, and `:110` sees `['b','fr-only','a']` instead of `['b','a']`. Because `fr-only` carries `oliveoil`, that break also triggers the guard, so first move `oliveoil` off `fr-only` or add a second non-English entry with allowed keys only. That way the failure lands on `:110` and not on `:105`.
5. `lib/aoe4-build-order/refresh-snapshot.test.ts:90` - test - The only break recorded for `:90` (`code` 1 on a hit) is "raw-data guard". In this test every fixture entry has `civs: ['en']` (`makeKinds`, `:17-23`), so a guard that runs before `filterEnglish` sees the same three hits and still returns code 1. As described, that break cannot fail `:90`. Direction: record a break that moves `code`, such as returning `code: 0` on the hit path, or removing the `unknown.length > 0` branch. `:90` then fails (1 before, 0 after).

## Acceptance criteria

1. `unknownCostKeys` order and no dedupe: **pass**. `refresh-snapshot.test.ts:56-71` covers two kinds (units, technologies, upgrades), two extra keys on one entry (`beta`, `alpha`, not alphabetical) and the same key on two entries. Entries are in non-sorted id order (`b` before `a`). The record has dedupe, kind-reversal, entry-sort and key-sort breaks failing at `:64`.
2. No hit without `costs` and for each allowed key: **pass**. `:48-54`, with the seven-row `it.each(ALLOWED_KEYS)`.
3. Refusal with an existing file: **pass on code**, and the test exists (`:84-98`, byte-identical check `:97`). The non-English part of the criterion is covered by `:100` (`fr-only` with `oliveoil`, code 0). The record gaps for this test are findings 2 and 5.
4. Clean run writes the snapshot: **pass on code** (`refresh-snapshot.mjs` writes only after the guard). The test's "does not write" claim is not checked by an assertion (finding 3), and its English-only claim has no row (finding 4).
5. Bad arguments: **pass**. `:114-126`: four rows, zero fetches (`:124`), file untouched (`:125`). Validation returns before `getJson`.
6. Strict `entrySchema.costs`: **pass**. `data-schema.ts:42-50` is `z.strictObject` with the seven keys, `total` required. The `rejects` rows `data.test.ts:75-76` fail at the base: `z.object` strips `oliveoil`, and the base schema has no `total`, so the parse succeeds. The shipped file passes (`accepts the shipped snapshot file` is green).
7. `unknownCostKeys(englishSnapshot)` is `[]`: **pass**. `data.test.ts:60-62` asserts on the list, so a failure prints `{ kind, id, key }`.
8. Docs: **pass**. The README table, step 3 (exit codes and refusal) and step 5, plus the design doc's "Game data snapshot" paragraph, state the exit 1 and no write. Neither says the refresh always writes. The separate false clause in the design doc is finding 1.
9. Existing tests keep their assertions; `npm test` and `tsc` pass: **pass**. No pre-existing assertion changed; `data.test.ts` only appends rows and a test. I ran `npm test` (3538 passed, 8 skipped, the known skips) and `npx tsc --noEmit && npm run lint:dup` (clean, 0 clones) in the scratch.
10. No invariant regressions: **pass** (below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. No number is moved into code. The guard tightens the data check, and `total` is now validated rather than stripped.
- A2 (resources never negative): holds. `costOf`, `canAfford` and spend are untouched. `SnapshotEntry.costs` type is unchanged.
- A3 (determinism): holds. `new Date()` in `refreshSnapshot` is in the offline data script, as before, not the simulation path.
- Runtime: `snapshotFileSchema` has no non-test importer, so making it strict does not change the runtime loader. That matches the design Default that the loader stays unchecked.

## Bot reconciliation

There is no `reviewBot.cli` or `rulesFile` in REPO.md, so this section does not apply.

## Non-blocking notes

- `data/aoe4-build-order/README.md:37-40`, `:48`: the new lines run to about 120-150 columns. The surrounding prose wraps at about 110.
- `lib/aoe4-build-order/data-schema.ts:42-50` lists the seven keys literally beside `SNAPSHOT_COST_KEYS`. That is correct, because the schema is in the app bundle and `snapshot-source.mjs` is "not imported by the app". The two lists can drift, though only partly unguarded: the shipped-file tests catch a key in one list but not the other once data uses it.
- The record row for `data.test.ts` cites `:61 test`, while the test item is at `:60`. I read it as that test's row.
- The `:49` "no costs object" break (`entry.costs ?? {}` changed to `entry.costs`) fails by a TypeError thrown inside the expect at `:49`, not by an assertion mismatch. The assertion does check the claim, since a realistic wrong implementation that reports a hit for a missing `costs` would fail `toEqual([])`, so I raise no finding.
- `refresh-snapshot.test.ts` defines its own `fakeFetch`. The one in `check-freshness.test.ts:73` is file-local and takes different options. The ticket asked for "its fake-fetch style", jscpd finds no clone, and no exemplar names a shared fetch fake, so this is not a convention finding.
- The main guard sets `process.exitCode`, while `check-freshness.mjs:74` calls `process.exit(code)`. Both meet the ticket. `exitCode` lets stdout flush.

## Conventions

- `refresh-snapshot.mjs` follows `check-freshness.mjs`: an exported async function returning a result object with an injectable `fetchImpl` passed to `getJson`, and the same `process.argv[1] && import.meta.url === pathToFileURL(...)` guard (`check-freshness.mjs:44`, `:71`).
- The test layout follows `check-freshness.test.ts`: an `entry`/`makeKinds` builder and a `fakeFetch` returning `{ impl, ... }`. The defects table is extended rather than copied.
- The structure tests in `check-freshness.test.ts:161-170` still hold: `snapshot-source.mjs` makes no file writes, and `refresh-snapshot.mjs` imports the shared source.

## Coverage

- Reviewed: every file in the diff (`README.md`, `refresh-snapshot.mjs`, `snapshot-source.mjs`, `docs/aoe4-build-order.md`, `data-schema.ts`, `data.test.ts`, `refresh-snapshot.test.ts`), plus the consumers `engine-common.ts` (`costOf`), `simulate.ts`/`houses.ts` cost reads, `model.ts` `RESOURCE_KINDS`, `check-freshness.mjs`, and `check-freshness.test.ts`.
- Ran: lint (`tsc` + jscpd, clean), `npm test` (green), and `mutation-items.sh` (hash matches).
- Not run: `npx next build`. The implementer reports it ok, and the diff changes no page or component. No page changed, so there was no UI inspection and the REPO checklist page-load step does not apply.
- No `LSP` tool was available. I checked callers with grep: `snapshotFileSchema` has test-only importers.
- REPO checklist: "Every diff" and "AoE4 build order" applied. No copied lib helper. The doc sentence contradicted by the code is finding 1.

## Required fixes

- [ ] docs/aoe4-build-order.md:94 - (text) replace the sentence beginning "The refresh script and the data test reject" with exactly: "The refresh script and the data test reject an entry whose `costs` has a key outside food, wood, gold, stone, total, popcap and time, because the engine pays only food, wood, gold and stone, so a new resource cost would go unpaid; the runtime loader does not check it."
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:91 - record a failing break for each assertion item without a row: `:91` (return the `wrote` line in stdout on the hit path), `:106` (extra stderr line on the clean path), `:107` (count entries before `filterEnglish` in the `wrote` line), `:111` (empty or unfiltered `buildings`), `:123` (change `USAGE` text); each row's failing `file:line` is that assertion.
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:108 - add `expect(readFileSync(out, 'utf8')).not.toBe('previous contents\n')` before the `JSON.parse`, and record it failing when `writeFileSync` is removed from `refreshSnapshot` (before: `'previous contents\n'`; after a clean run: the snapshot JSON).
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:100 - add a claim row for "writes the English entries": break = drop `filterEnglish` in the kind loop; make the non-English fixture entry able to reach `:110` without tripping the guard (move `oliveoil` off it or add a second non-English entry with allowed keys), so `:110` fails (`['b','a']` expected, the unfiltered order received).
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:90 - record a break that fails `:90`, e.g. return `code: 0` on the hit path; the recorded "raw-data guard" break cannot move it because every entry in this test is English.

## Verdict

verdict: REQUEST_CHANGES
tip: ffd2b792849f3b9d65bcadf7ae28686ac3e6d50e
text-only: no
