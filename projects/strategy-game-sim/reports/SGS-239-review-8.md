# SGS-239 review 8

- Branch `sgs-239-snapshot-cost-key-guard`, tip 4c809df868be15822c1b692315930e1a5572778c, base `origin/main` (not stacked). Full review after rework 1. Review 6 bounced ffd2b79. The manager asked for a full review, so I reviewed the whole branch and checked each of review 6's Required fixes on top.
- Scratch: `worktrees/review-sgs-239-snapshot-cost-key-guard` (removed after this report).
- `mutation-items.sh` over `origin/main..HEAD`: `at 4c809df868be15822c1b692315930e1a5572778c 52fe645557210a73`. That matches the hash in implementer-7's Mutation checks. No acceptance-test report exists, so I checked the rows one by one.

## Blocking findings

None.

## Review 6 Required fixes

1. `docs/aoe4-build-order.md:94`: **landed verbatim**. The sentence matches the required text exactly. Every fact it states is still there: the refresh script and the data test both reject, the seven allowed keys are named, and the runtime loader does not check. It is true of the code. `costOf`, `canAfford` and `payCost` in `engine-common.ts:25-62` loop only over `RESOURCE_KINDS` (`model.ts:25`, the four resources). `refreshSnapshot` refuses on a hit. The strict schema and `unknownCostKeys` reject in the data test. `loadGameData` has no cost-key check.
2. `:91`, `:106`, `:107`, `:112` (was `:111`), `:133` (was `:123`): **each has a row now**. The row's break fails its own assertion (implementer-7 table).
3. `:108`: **added**. `expect(readFileSync(out, 'utf8')).not.toBe('previous contents\n')` comes before the parse. Precondition: `beforeEach` writes `'previous contents\n'` (`:80`). Removing `writeFileSync` fails it at `:108`. The assertions before it (`:105-107`) do not depend on the write, so they pass first.
4. `:100` "writes the English entries": **done**. The `fr-only` fixture entry now carries only allowed keys (`:102`). Writing the unfiltered units fails `:111`: `['b','fr-only','a']` is received where `['b','a']` is expected. The other-civ case moved to its own test, `:115`, where the raw-data-guard break fails `:120`. That break is the rejected alternative.
5. `:90`: **row added**. The hit path returns `code: 0`, which fails `:90`.

## Mutation record check (full range)

Each item from `mutation-items.sh` has a row that fails on its own assertion:

- `data.test.ts:60/:61`, plus the two `rejects` rows (which fail at the `it.each` assertion): implementer-5. Unchanged since then.
- `refresh-snapshot.test.ts:48/:49`, `:52/:53`, `:56/:64` and their claim rows: implementer-5. The test lines and `snapshot-source.mjs` have not changed since ffd2b79.
- `:84` test: `:90`, `:91` (implementer-7); `:92` and `:97` (implementer-5; the test and the code are unchanged).
- `:100` test: `:105`, `:106`, `:107`, `:108`, `:110`, `:111`, `:112` (implementer-7). The test name makes four claims, each with a row: writes (`:108`), English entries (`:111`, unfiltered write), upstream order (`:111`, id sort), only allowed keys (`:105`).
- `:115` test: `:120` (guard on the raw data), `:121` (write unfiltered units, which is an assertion mismatch).
- `:124` table: rows `:125-:127` (implementer-7) and `:128` (implementer-5, recorded at old line `:118`; the test and the validation code are unchanged) each fail `:132`. `:133` fails when the `USAGE` text changes. `:134` fails on a fetch before validation. `:135` fails on a write before validation.

## Acceptance criteria

1. `unknownCostKeys` order and no dedupe: **pass**. `refresh-snapshot.test.ts:56-71`: three kinds, two extra keys on one entry in non-alphabetical order, the same key on two entries, entries not sorted by id. The dedupe, kind-reversal, entry-sort and key-sort breaks each fail `:64`.
2. No hit without `costs`, and none for each allowed key alone: **pass**. `:48-54`.
3. Refusal with an existing file: **pass**. `:84-98` returns code 1, one line per hit, and leaves the file byte-identical (`:97`). The non-English entry with an extra key is filtered first and causes no hit: `:115-122`.
4. Clean run writes the snapshot: **pass**. `:100-113`: the file changes (`:108`), `source.patch` is the argument (`:110`), and units are English only in upstream order (`:111`). The guard-before-filter break fails `:120`. The no-write break fails `:108`.
5. Bad arguments: **pass**. `:124-136`: four rows, the usage line, zero fetches, file untouched. In `refresh-snapshot.mjs:17-19`, validation returns before any `getJson`.
6. Strict `entrySchema.costs`: **pass**. `data-schema.ts` uses `z.strictObject` with the seven keys, and `total` is required. The `rejects` rows (`data.test.ts:75-76`) fail at the base, because `z.object` strips `oliveoil` and the base schema has no `total`. The shipped file passes.
7. `unknownCostKeys(englishSnapshot)` is `[]`: **pass**. `data.test.ts:60-62` asserts on the list itself, so a failure prints `{ kind, id, key }`.
8. Docs: **pass**. The README file table, step 3 (exit codes, refusal lines, no write) and step 5 state the behavior. So does the design doc's "Game data snapshot" paragraph. Neither doc says the refresh always writes.
9. Existing tests keep their assertions; `npm test` and `tsc` pass: **pass**. No pre-existing assertion changed: `data.test.ts` only appends two defect rows and one test. I ran these in the scratch: `npm test` (3539 passed, 8 skipped, all known skips) and `npx tsc --noEmit && npm run lint:dup` (clean, 0 clones).
10. No invariant regressions: **pass** (below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. No number moves into code. `total` is now validated instead of stripped.
- A2 (resources never negative): holds. Payment code is untouched, and `SnapshotEntry.costs` is unchanged.
- A3 (determinism): holds. `new Date()` in `refreshSnapshot` runs in the offline data script, not in the simulation path.
- The spec-checklist A1-A3 and Scope/Naming items all hold. `snapshotFileSchema` has only test importers, so the runtime loader stays unchecked, as the design Defaults require.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`. Not applicable.

## Non-blocking notes

- `docs/aoe4-build-order.md:96` and `data/aoe4-build-order/README.md:37-40`, `:48`: these lines run to about 120-150 columns. The surrounding prose wraps at about 110.
- `refresh-snapshot.mjs:3`: the header says "one stderr line per key". The code prints one line per hit (key on entry). The README says "per hit". This is close enough that I raise no finding.
- `refresh-snapshot.test.ts:84`, `:100`, `:115`: each repeats `makeKinds()` / `fakeFetch(kinds)` / `refreshSnapshot(ARGS, impl, out)`. Those three calls are already shared helpers, and each test asserts different things. A `run(units)` helper would trim it, but it is not needed.
- `data-schema.ts` lists the seven keys separately from `SNAPSHOT_COST_KEYS`. This is required, because the schema is in the app bundle and the `.mjs` is not imported by the app. The shipped-file tests catch drift once data uses a key.

## Conventions

- `refresh-snapshot.mjs` follows the shape of `check-freshness.mjs:45-75`: an exported async function that returns a result object, an injectable `fetchImpl` passed to `getJson`, and the same `import.meta.url === pathToFileURL(process.argv[1]).href` main guard.
- `refresh-snapshot.test.ts` follows the `entry`/`makeKinds`/`fakeFetch` builder style of `check-freshness.test.ts`, with the bad-argument cases as an `it.each` table.

## Coverage

- Reviewed every file in the diff: `data/aoe4-build-order/README.md`, `refresh-snapshot.mjs`, `snapshot-source.mjs`, `docs/aoe4-build-order.md`, `lib/aoe4-build-order/data-schema.ts`, `data.test.ts` and `refresh-snapshot.test.ts`. Also read `check-freshness.mjs`, the `engine-common.ts` payment loops and `model.ts` `RESOURCE_KINDS`.
- Ran lint (`tsc` + jscpd), `npm test` and `mutation-items.sh`.
- Not run: `npx next build`. This rework changed only a test file and one doc sentence. The implementer reported the earlier pass building clean. No page or component changed, so I did no UI inspection, and the REPO checklist's page-load step does not apply.
- No `LSP` tool was available. I checked callers with grep.
- REPO checklist: applied "Every diff" and "AoE4 build order". No lib helper is copied (`unknownCostKeys` lives once, in `snapshot-source.mjs`). No doc sentence is contradicted. REVIEW.md does not exist. LESSONS.md has only an `acceptance/**` entry, which does not apply.

## Verdict

verdict: APPROVE
tip: 4c809df868be15822c1b692315930e1a5572778c
