# SGS-239: Refuse an unknown snapshot cost key in the refresh script and the data test

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M15
- **Priority**: high
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator: A1, A2, A3 (the change touches `data/aoe4-build-order/**` and `lib/aoe4-build-order/**`; it adds a data guard and changes no value the simulation reads)
- **Unverified assumptions**: zod ^4.6.7 `z.strictObject` rejects an extra key with an `unrecognized_keys` issue that names the key and its path (a unit test exercises it for real); upstream cost objects may gain keys the fake fetch in tests only imitates
- **LOC estimate**: 100 (`snapshot-source.mjs` list and `unknownCostKeys` ~20; `refresh-snapshot.mjs` split into an exported function plus a main guard ~50; `data-schema.ts` `costs` ~10; tests and docs excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: design/M15.md "Cost-key guard" (criteria M15.2, M15.5); plans/M15-20261214.md outline A

## Context

The refresh script copies upstream entries verbatim, and `entrySchema.costs` in `lib/aoe4-build-order/data-schema.ts` is a non-strict zod object, so a new upstream cost key (for example `oliveoil`, which exists on Byzantine entries only today) would be copied into the snapshot, stripped silently by the schema and ignored by `costOf()` in `engine-common.ts`, which loops over food, wood, gold and stone only. A cost the simulator cannot see would make timings wrong with nothing failing. This ticket makes both the refresh and the data test refuse an unknown cost key; the runtime loader stays unchecked (design Defaults).

## Scope

- `data/aoe4-build-order/snapshot-source.mjs`: add the exported list `SNAPSHOT_COST_KEYS` (food, wood, gold, stone, total, popcap, time) and the exported `unknownCostKeys(snapshotLike)`, where `snapshotLike` is `{ units, buildings, technologies, upgrades }`. It returns `[{ kind, id, key }]` for every cost key outside the list, in `KINDS` order, then file order of the entries, then key order within an entry's `costs`. An entry with no `costs` object yields no hit. The module keeps its no-side-effect, no-file-write properties (the structure test in `check-freshness.test.ts` pins them). Its header comment names what the module now also owns.
- `data/aoe4-build-order/refresh-snapshot.mjs`: today it is top-level code (argv parse, fetch, write, `process.exit`). (respec 1) Turn it into an exported function that owns the whole decision, including the write. It takes the three arguments, an injectable fetch (passed to `getJson` as `checkFreshness` does), and an injectable output path that defaults to `data/aoe4-build-order/aoe4world/english.json` (resolved beside the script, as today). It validates the arguments, builds the snapshot as today, runs `unknownCostKeys` after `filterEnglish`, writes the output path only when there is no hit, and returns the outcome (exit code plus the lines to print) without calling `process.exit`. The `import.meta.url === pathToFileURL(process.argv[1]).href` main guard that `check-freshness.mjs` uses only passes `process.argv` with the default path, prints the returned lines, and sets the exit code; it makes no decision of its own. Behavior of the function:
  - no hit: writes the snapshot to the output path as today, with `source.patch` taken from the argument, and returns exit 0 with the `wrote ...` line;
  - any hit: returns exit 1 with one stderr line per hit in the form `unknown cost key <key> on <kind> <id>`, and does not write: a file already at the output path is left byte-identical;
  - bad arguments: returns exit 1 with the usage line, before any fetch and without writing.

  The header comment documents the new exit 1 beside the usage-error exit 1. The script keeps importing the shared source and defining none of it (an existing structure test pins this). `refresh-snapshot.mjs` is not in the `check-freshness.test.ts` "makes no file writes" list, so moving the write into the function breaks no structure test.
- `lib/aoe4-build-order/data-schema.ts`: `entrySchema.costs` becomes `z.strictObject` with exactly the seven `SNAPSHOT_COST_KEYS` as numbers. `total` is new to the schema: all 153 shipped entries carry it and the schema strips it today. It is required. The `SnapshotEntry.costs` type in `data.ts` does not change.
- `lib/aoe4-build-order/data.test.ts`: in "data file schemas", add `rejects` defect rows for an extra `oliveoil` cost key on one entry and for an entry missing `total`; add a test that `unknownCostKeys(englishSnapshot)` is `[]` and whose failure output names the offending kind, entry id and key (assert on the list itself so the failure message carries them). Importing the `.mjs` from vitest already works (`check-freshness.test.ts` does it).
- New `lib/aoe4-build-order/refresh-snapshot.test.ts`, beside `check-freshness.test.ts`, following its fake-fetch style. Cases below under Acceptance criteria.
- Docs this makes untrue or incomplete (Scope names the statement, the implementer writes the replacement):
  - `data/aoe4-build-order/README.md`: the file table rows for `refresh-snapshot.mjs` ("rewrites `data/aoe4-build-order/aoe4world/english.json`", no mention of refusing) and `snapshot-source.mjs` (its list of what it holds); "Refreshing the snapshot" step 3 (describes only a successful write; must state that an unknown cost key makes it print the lines, exit 1 and write nothing) and step 5 (the test run now also fails on an unknown cost key). Exit 1 documented there.
  - `docs/aoe4-build-order.md` "Game data snapshot" paragraph: gains one sentence that the refresh and the data test reject a cost key outside the allowed list, and that the runtime loader does not check it.
  - Doc comments and headers naming the old behavior: the header of `refresh-snapshot.mjs` and of `snapshot-source.mjs` ("shared by refresh-snapshot.mjs and check-freshness.mjs").
- Existing tests: the search found none that depends on the change. `data.test.ts` "accepts the shipped snapshot file" keeps passing because every shipped entry uses exactly the seven keys; `check-freshness.test.ts` structure tests keep their assertions. The implementer lists any test it edits.

**Out of scope:** refreshing the snapshot to patch 17.1 (a later ticket), `check-freshness.mjs` (staleness stays a pure diff), a check in `loadGameData`, any exclusion rule for a cost key, and the `SnapshotEntry` type.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `unknownCostKeys` returns an empty list for a snapshot-like object whose entries use only the allowed keys, and returns one `{ kind, id, key }` hit per extra key otherwise; a test covers hits in two different kinds and two extra keys on one entry, and asserts the order is kind (`KINDS` order), then entry order, then key order. A test fails if hits are sorted differently or deduplicated by key across entries.
- [ ] `unknownCostKeys` yields no hit for an entry without a `costs` object, and for each of the seven allowed keys alone (a test fails if `total` or `popcap` is treated as unknown).
- [ ] (respec 1) The refresh function, run with an injected fetch whose upstream entries carry an unknown cost key on an English entry and with a temp output path that already holds a file, returns exit 1 and one `unknown cost key <key> on <kind> <id>` line per hit, and the file at the temp path is byte-identical afterwards. A test fails if the function writes before the guard, or writes despite a hit. An entry with the same extra key but a non-English `civs` is filtered out first and causes no hit.
- [ ] (respec 1) The refresh function with an injected fetch returning only allowed keys and a temp output path returns exit 0 and writes the snapshot to that path: the file parses to a snapshot with `source.patch` equal to the patch argument and the English entries only, in upstream order. A test fails if the guard runs before `filterEnglish` (a non-English entry with an extra key must not refuse) or if a clean run does not write.
- [ ] (respec 1) The refresh function with bad arguments returns exit 1 with the usage line, calls the injected fetch zero times, and leaves a file at the temp output path byte-identical.
- [ ] The strict `entrySchema.costs` rejects a snapshot entry carrying an extra cost key and one missing `total`, and the data test's `rejects` rows for both fail at the base; the shipped file still passes `snapshotFileSchema`.
- [ ] `unknownCostKeys(englishSnapshot)` is `[]` for the shipped snapshot, and the test's failure output names the kind, id and key of a hit.
- [ ] Docs: the data README file table, "Refreshing the snapshot" steps and exit codes, and the `docs/aoe4-build-order.md` "Game data snapshot" paragraph state that an unknown cost key makes the refresh exit 1 without writing; neither doc describes the refresh as always writing the snapshot.
- [ ] Existing tests keep their assertions; `npm test` and `npx tsc --noEmit` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-14

- Underspecified: Scope had the exported refresh function never write while criterion 3 asked a test to observe that it wrote nothing, so the write-only-on-exit-0 decision sat in the untested main guard.
- Changed: the function now owns the write through an injectable output path and validates arguments itself; the main guard only passes argv, prints and sets the exit code. Criteria 3 to 5 now check a temp output path (byte-identical on a hit or bad arguments, holds the snapshot on a clean run).
- Branch work: none exists yet; nothing to keep.

## Rework 1 - 2026-12-14 (review)

Source: reports/SGS-239-review-6.md; passed tips: none; bounced tip: ffd2b792849f3b9d65bcadf7ae28686ac3e6d50e

### Findings

- docs/aoe4-build-order.md:94-96: sentence says the engine reads only food, wood, gold and stone; simulate.ts and houses.ts also read costs.popcap and costs.time.
- lib/aoe4-build-order/refresh-snapshot.test.ts:90,91,100,106,107,108,111,123: mutation record gaps and one test whose row fails at a JSON.parse, not an assertion.

### Required fixes

- [ ] docs/aoe4-build-order.md:94 - (text) replace the sentence beginning "The refresh script and the data test reject" with exactly: "The refresh script and the data test reject an entry whose `costs` has a key outside food, wood, gold, stone, total, popcap and time, because the engine pays only food, wood, gold and stone, so a new resource cost would go unpaid; the runtime loader does not check it."
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:91 - record a failing break for each assertion item without a row: `:91` (return the `wrote` line in stdout on the hit path), `:106` (extra stderr line on the clean path), `:107` (count entries before `filterEnglish` in the `wrote` line), `:111` (empty or unfiltered `buildings`), `:123` (change `USAGE` text); each row's failing `file:line` is that assertion.
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:108 - add `expect(readFileSync(out, 'utf8')).not.toBe('previous contents\n')` before the `JSON.parse`, and record it failing when `writeFileSync` is removed from `refreshSnapshot` (before: `'previous contents\n'`; after a clean run: the snapshot JSON).
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:100 - add a claim row for "writes the English entries": break = drop `filterEnglish` in the kind loop; make the non-English fixture entry able to reach `:110` without tripping the guard (move `oliveoil` off it or add a second non-English entry with allowed keys), so `:110` fails (`['b','a']` expected, the unfiltered order received).
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:90 - record a break that fails `:90`, e.g. return `code: 0` on the hit path; the recorded "raw-data guard" break cannot move it because every entry in this test is English.
