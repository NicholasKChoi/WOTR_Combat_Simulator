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
- `data/aoe4-build-order/refresh-snapshot.mjs`: today it is top-level code (argv parse, fetch, write, `process.exit`). Turn it into an exported function that takes the arguments and an injectable fetch, builds the snapshot as today, runs `unknownCostKeys` after `filterEnglish` and before anything is written, and returns the outcome without writing or exiting; add the `import.meta.url === pathToFileURL(process.argv[1]).href` main guard that `check-freshness.mjs` uses, which writes the file and sets the exit code. Behavior:
  - no hit: writes as today, with `patch` taken from the argument, and exits 0;
  - any hit: one stderr line per hit in the form `unknown cost key <key> on <kind> <id>`, exit 1, nothing written (the existing `english.json` is untouched);
  - usage errors keep exiting 1 with the usage line.

  The header comment documents the new exit 1 beside the usage-error exit 1. The script keeps importing the shared source and defining none of it (an existing structure test pins this).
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
- [ ] The refresh function, run with an injected fetch whose upstream entries carry an unknown cost key on an English entry, reports one `unknown cost key <key> on <kind> <id>` line per hit, a failing exit code of 1, and performs no write (a test with the write seam observed or a temp output path fails if a file is written). An entry with the same extra key but a non-English `civs` is filtered out first and causes no hit.
- [ ] The refresh function with an injected fetch returning only allowed keys returns the snapshot with `source.patch` equal to the patch argument, the English entries only and in upstream order, and exit 0; a test fails if the guard runs before `filterEnglish` (a non-English entry with an extra key must not refuse).
- [ ] Running `refresh-snapshot.mjs` with bad arguments still exits 1 with the usage line (a test of the exported function or the main guard).
- [ ] The strict `entrySchema.costs` rejects a snapshot entry carrying an extra cost key and one missing `total`, and the data test's `rejects` rows for both fail at the base; the shipped file still passes `snapshotFileSchema`.
- [ ] `unknownCostKeys(englishSnapshot)` is `[]` for the shipped snapshot, and the test's failure output names the kind, id and key of a hit.
- [ ] Docs: the data README file table, "Refreshing the snapshot" steps and exit codes, and the `docs/aoe4-build-order.md` "Game data snapshot" paragraph state that an unknown cost key makes the refresh exit 1 without writing; neither doc describes the refresh as always writing the snapshot.
- [ ] Existing tests keep their assertions; `npm test` and `npx tsc --noEmit` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
