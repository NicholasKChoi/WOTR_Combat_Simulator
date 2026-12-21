# SGS-258 implementer report 3

- Ticket: SGS-258 (Add Abbasid game data, civ ids, per-civ snapshot refresh and freshness check), risk standard
- Branch: `sgs-258-abbasid-data`, base `origin/main` (e418e0a)
- Tip: `9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2` (one commit)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-258-abbasid-data`
- First pass; `checkout.sh task` created the checkout (no pre-call record or own-commit check applies).

## Files touched

- `data/aoe4-build-order/snapshot-source.mjs`: `CIV_CODES` and `filterCiv` replace `CIV` and `filterEnglish`; header updated.
- `data/aoe4-build-order/refresh-snapshot.mjs`: writes `<outDir>/<civ>.json` for every `CIV_CODES` key at one source block; all checks (usage, unknown cost keys per civ, empty civ) run before any write.
- `data/aoe4-build-order/check-freshness.mjs`: `checkFreshness(snapshots, fetchImpl)` keyed by civ; one upstream fetch at HEAD, per-civ filter, worst exit code; CLI reads every `aoe4world/<civ>.json`.
- `data/aoe4-build-order/aoe4world/abbasid.json` (new) and `english.json` (only `source.fetchedAt` changed): one real refresh run at the pinned commit (see Codegen/build).
- `data/aoe4-build-order/rules/abbasid.json` (new): starting state, supply, empty effects and upgrade targets, `entryAgeOverrides` for `house-of-wisdom` = 1.
- `lib/aoe4-build-order/model.ts`: `CivId` widened, `CIV_IDS`, `DEFAULT_CIV`, `CIV_NAMES`, `isCivId` (list membership).
- `lib/aoe4-build-order/data.ts`: `CIV_FILES` abbasid row, `entryAgeOverrides` on `CivData`, `withEntryAges` (copies, both indexes, unknown-key throw), `SnapshotEffect.select` optional.
- `lib/aoe4-build-order/data-schema.ts`: optional `entryAgeOverrides` (integer 1..4 hand value); snapshot effects may omit `select`.
- `lib/aoe4-build-order/effects.ts`: `selects` treats a missing `select` as selecting nothing.
- `lib/aoe4-build-order/civ-rules.ts`: `CIV_RULES` abbasid row, `NO_CIV_RULES` comment.
- `lib/aoe4-build-order/test-helpers.ts`: `ABBASID`.
- `.github/workflows/aoe4-data-freshness.yml`: step renamed "Compare the civ snapshots with upstream".
- `data/aoe4-build-order/README.md`, `docs/aoe4-build-order.md`: per-civ files, one-run refresh, all-or-nothing, worst-exit rule, `entryAgeOverrides`.
- Tests: new `abbasid-data.test.ts`, `abbasid-snapshot.test.ts`; edited `check-freshness.test.ts`, `refresh-snapshot.test.ts`, `data.acceptance.test.ts`, `effects.test.ts`, `model.test.ts` (below).

## Tests run

- Final tip: `npx tsc --noEmit` clean, `npm run lint:dup` 0 clones, `npm test`: 132 files passed, 1 skipped; 4270 passed, 2 skipped (the 2 skipped are the known `blob-build-store.live.test.ts` tests; REPO.md Tooling gaps).
- Invariants encoded: civ ids are list membership only; `CIV_CODES` keys equal `CIV_IDS`; refresh writes every civ or none, at one source block, and overwrites whole files; freshness compares each civ with its own code at one upstream sha and exit 2 beats 1 beats 0; Abbasid snapshot has only `ab` entries, unique ids, all four kinds, the same `source` as English; `entryAgeOverrides` replaces every tier in both `byId` and `byBaseId` on copies, never in place; an unknown override key throws; English loads with its snapshot ages; `civRules` returns `NO_CIV_RULES` for both civs.
- No acceptance spec file added or edited; none run.

## Pre-existing tests edited

- `lib/aoe4-build-order/check-freshness.test.ts`: imports `CIV_CODES`-era names (`filterCiv` for `CIV`/`filterEnglish`); `entry`/`makeKinds` take a civ code; `fakeFetch` serves English, Abbasid and `fr` entries; the `checkFreshness` tests call it with `{ english, abbasid }`; the filter test (`snapshot-source`) now tests `filterCiv` for `en` and `ab`; the structure regex names `CIV_CODES` and `filterCiv`. Allowed by Scope ("Tests that depend on the change").
- `lib/aoe4-build-order/refresh-snapshot.test.ts`: the `refreshSnapshot` describe is rewritten for an output directory and two civs; the pre-existing cases are kept as cases (usage rows, extra key on another civ, unknown key refusal now naming the civ). `unknownCostKeys` tests untouched. Allowed by Scope.
- `lib/aoe4-build-order/data.acceptance.test.ts`: `model.ts` export-list pin gains `CIV_IDS`, `DEFAULT_CIV`, `CIV_NAMES`, `isCivId`; one new test pins `abbasid.json` `source` to `english.json`'s. Allowed by Scope; the commit, patch and count pins are untouched.
- `lib/aoe4-build-order/model.test.ts`, `lib/aoe4-build-order/effects.test.ts`: additions only (a new describe each, plus the import lines).
- `data.test.ts`, `snapshot-change.test.ts`, `simulate.test.ts`: not edited.

## Doc claims

- `README.md` "the same `source` as `english.json`: one refresh run writes both files at one commit and patch": `refresh-snapshot.mjs` builds one `source` and writes it into every civ's file (`refreshSnapshot`, line 30-59); pinned by `data.acceptance.test.ts:37`.
- `README.md` "Every check runs before any write, so either every file is written or none is. Existing files are overwritten, never merged.": `problems(snapshots)` then `writeFileSync` loop in `refreshSnapshot`; `refresh-snapshot.test.ts:117,126,138,158,179`.
- `README.md` "The exit code is the worst over the civs and upstream: 2 beats 1 beats 0.": `checkFreshness` returns `EXIT_UNREACHABLE` from the single upstream fetch before comparing any civ, then `EXIT_STALE` if any civ is stale; `check-freshness.test.ts:163`, `:130`, `:105`.
- `README.md`/`docs` "`entryAgeOverrides` ... applies it to copies of the entries, in both `byId` and `byBaseId`, so the snapshot file keeps the upstream age; a key that names no baseId ... is a load error": `data.ts:withEntryAges` and `buildGameData`; `abbasid-data.test.ts:97,98,109,130`.
- `README.md` "A refresh that corrects the age upstream makes the data test for the override fail": `abbasid-data.test.ts:96` asserts the imported age is not 1.
- `docs/aoe4-build-order.md` "Abbasid has no effects and no upgrade targets yet, so its upgrades are rejected as `unsupported-tech`": `rules/abbasid.json` `upgradeTargets: {}` and `effects.ts:classifyUpgrade` returns `unsupported-tech` when `upgradeTargets` lacks the baseId. Not covered by a test of its own.
- `docs/aoe4-build-order.md` "`civRules('english')` and `civRules('abbasid')` return `NO_CIV_RULES`": `civ-rules.ts:28-29`; `abbasid-data.test.ts:158,159`.
- Source comments: `model.ts` `CivId`, `CIV_IDS`, `DEFAULT_CIV`, `CIV_NAMES`, `isCivId` ("True only for a value listed in CIV_IDS; prototype names such as `constructor` are not civs": `CIV_IDS.some`, `model.test.ts:23`); `snapshot-source.mjs` "Keys equal CIV_IDS in lib/aoe4-build-order/model.ts (a unit test checks it ...)": `abbasid-snapshot.test.ts:12`; `data.ts` `SnapshotEffect.select` "Absent on some upstream effects that select nothing (hitpoints)": the Abbasid snapshot has two such effects (`city-planning-2`, `public-libraries-4`, both `hitpoints`); `data-schema.ts` "Upstream omits `select` on some hitpoints effects."; `check-freshness.mjs` header "the worst over the civs"; `refresh-snapshot.mjs` header.
- The `rules/abbasid.json` `source` strings say the values were not read from a page (see Out-of-scope findings).

## Pinned outputs

None pinned from the engine. The real refresh gave English 43 units, 30 buildings, 69 technologies, 11 upgrades (matches the existing `data.acceptance.test.ts` pin) and Abbasid 38, 25, 97, 13; no test pins the Abbasid counts.

## Mutation checks

Items list: `at 9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2 41ea63e3ce3a0a5c`

Runs were made in the scratch `mutate-SGS-258` (`checkout.sh scratch ... mutate-SGS-258 sgs-258-abbasid-data sgs-258-abbasid-data`), never in the task checkout. Provisioning: `link-node-modules.sh .` through `run.sh` (no codegen is set). Each break ran with `npx vitest run <file> --reporter=json` and was reset with `git checkout -- .` plus `git diff --exit-code` before the next. `tree-record.sh` of the task checkout before and after: status listing empty both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). One break (override only in `byId`, row `abbasid-data.test.ts:108`) was rerun alone with `-t 'replaces every tier'`, since in a whole-file run the unfrozen imported entry is mutated by the earlier freezing test and the first failing line moves to 109.

| item | break (file:line, change; alternative) | failing line |
|---|---|---|
| lib/aoe4-build-order/model.test.ts:6 | see its claim rows | see rows |
| claim lib/aoe4-build-order/model.test.ts:6 lists english then abbasid | model.ts:7 swap to `['abbasid','english']` | lib/aoe4-build-order/model.test.ts:7 |
| claim lib/aoe4-build-order/model.test.ts:6 names both | model.ts:11 `'Abbasid'` for `'Abbasid Dynasty'` | lib/aoe4-build-order/model.test.ts:9 |
| claim lib/aoe4-build-order/model.test.ts:6 defaults to english | model.ts:9 `DEFAULT_CIV = 'abbasid'` | lib/aoe4-build-order/model.test.ts:8 |
| lib/aoe4-build-order/model.test.ts:7 | model.ts:7 swapped order | lib/aoe4-build-order/model.test.ts:7 |
| lib/aoe4-build-order/model.test.ts:8 | model.ts:9 `'abbasid'` | lib/aoe4-build-order/model.test.ts:8 |
| lib/aoe4-build-order/model.test.ts:9 | model.ts:11 shorter name | lib/aoe4-build-order/model.test.ts:9 |
| lib/aoe4-build-order/model.test.ts:12 | each row below; stated choice (own-key or list membership, not `in`): model.ts:14 alternative `typeof value === 'string' && value in CIV_NAMES`, a working lookup | lib/aoe4-build-order/model.test.ts:23 (rows constructor, __proto__, toString) |
| claim lib/aoe4-build-order/model.test.ts:12 true exactly for CIV_IDS values | model.ts:14 `value !== 'english' &&` (and the same for abbasid) | lib/aoe4-build-order/model.test.ts:23 |
| claim lib/aoe4-build-order/model.test.ts:12 false for non-ids | model.ts:14 `value === X \|\|` for each X below | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:13 | model.ts:14 `value !== 'english' &&` | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:14 | model.ts:14 `value !== 'abbasid' &&` | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:15 | model.ts:14 `value === 'french' \|\|` | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:16 | model.ts:14 `value === '' \|\|` | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:17 | model.ts:14 `value === undefined \|\|` | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:18 | model.ts:14 `value === null \|\|` | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:19 | model.ts:14 `value === 'constructor' \|\|` (and the `in` alternative) | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:20 | model.ts:14 `value === '__proto__' \|\|` (and the `in` alternative) | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:21 | model.ts:14 `value === 'toString' \|\|` (and the `in` alternative) | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/model.test.ts:23 | the row breaks above | lib/aoe4-build-order/model.test.ts:23 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:11 | `CIV_CODES` extra key | lib/aoe4-build-order/abbasid-snapshot.test.ts:12 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:12 | snapshot-source.mjs:8 add `fr: 'fr'` | lib/aoe4-build-order/abbasid-snapshot.test.ts:12 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:17 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-snapshot.test.ts:17 passes the snapshot schema | data-schema.ts:50 `age: z.string()` | lib/aoe4-build-order/abbasid-snapshot.test.ts:19 |
| claim lib/aoe4-build-order/abbasid-snapshot.test.ts:17 uses only allowed cost keys | snapshot-source.mjs `unknownCostKeys` filter `key === 'food'` | lib/aoe4-build-order/abbasid-snapshot.test.ts:20 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:19 | as above | lib/aoe4-build-order/abbasid-snapshot.test.ts:19 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:20 | as above | lib/aoe4-build-order/abbasid-snapshot.test.ts:20 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:23 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-snapshot.test.ts:23 holds only Abbasid entries | abbasid.json first unit `civs` set to `["fr"]` | lib/aoe4-build-order/abbasid-snapshot.test.ts:25 |
| claim lib/aoe4-build-order/abbasid-snapshot.test.ts:23 unique ids | abbasid.json second unit gets the first unit's id | lib/aoe4-build-order/abbasid-snapshot.test.ts:26 |
| claim lib/aoe4-build-order/abbasid-snapshot.test.ts:23 at least one entry of each kind | abbasid.json `upgrades` emptied | lib/aoe4-build-order/abbasid-snapshot.test.ts:28 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:25 | as above | lib/aoe4-build-order/abbasid-snapshot.test.ts:25 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:26 | as above | lib/aoe4-build-order/abbasid-snapshot.test.ts:26 |
| lib/aoe4-build-order/abbasid-snapshot.test.ts:28 | as above | lib/aoe4-build-order/abbasid-snapshot.test.ts:28 |
| lib/aoe4-build-order/data.acceptance.test.ts:36 | abbasid.json `source.patch` set to `0.0`; and `source.fetchedAt` set to another time | lib/aoe4-build-order/data.acceptance.test.ts:37 |
| lib/aoe4-build-order/data.acceptance.test.ts:37 | same two breaks (any field differs) | lib/aoe4-build-order/data.acceptance.test.ts:37 |
| lib/aoe4-build-order/abbasid-data.test.ts:24 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:24 civ is abbasid | data.ts:208 `buildGameData('english', ...)` for the loaded civ | lib/aoe4-build-order/abbasid-data.test.ts:25 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:24 same source as English | abbasid.json `source.patch` changed | lib/aoe4-build-order/abbasid-data.test.ts:26 |
| lib/aoe4-build-order/abbasid-data.test.ts:25 | as the civ claim | lib/aoe4-build-order/abbasid-data.test.ts:25 |
| lib/aoe4-build-order/abbasid-data.test.ts:26 | as the source claim | lib/aoe4-build-order/abbasid-data.test.ts:26 |
| lib/aoe4-build-order/abbasid-data.test.ts:29 | see claim row | see row |
| claim lib/aoe4-build-order/abbasid-data.test.ts:29 same instance on every call | data.ts:211 `loaded.set` removed | lib/aoe4-build-order/abbasid-data.test.ts:30 |
| lib/aoe4-build-order/abbasid-data.test.ts:30 | data.ts:211 `loaded.set` removed | lib/aoe4-build-order/abbasid-data.test.ts:30 |
| lib/aoe4-build-order/abbasid-data.test.ts:31 | data.ts:202,211 cache keyed by `'english'` (Abbasid gets English's instance) | lib/aoe4-build-order/abbasid-data.test.ts:31 |
| lib/aoe4-build-order/abbasid-data.test.ts:34 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:34 civ rules frozen | data.ts:194 `civData` not frozen | lib/aoe4-build-order/abbasid-data.test.ts:37 (end of the assertion that starts at :35) |
| claim lib/aoe4-build-order/abbasid-data.test.ts:34 entries frozen | data.ts:186-187 both `forEach(deepFreeze)` calls removed | lib/aoe4-build-order/abbasid-data.test.ts:40 (end of the assertion that starts at :38) |
| lib/aoe4-build-order/abbasid-data.test.ts:35 | data.ts:194 `civData` not frozen | lib/aoe4-build-order/abbasid-data.test.ts:37 |
| lib/aoe4-build-order/abbasid-data.test.ts:38 | data.ts:186-187 removed | lib/aoe4-build-order/abbasid-data.test.ts:40 |
| lib/aoe4-build-order/abbasid-data.test.ts:43 | see rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:43 throws for `'x'` | data.ts:206 `CIV_FILES.get(civ) ?? CIV_FILES.get('english')` | lib/aoe4-build-order/abbasid-data.test.ts:44 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:43 throws for `'constructor'` | data.ts:206 fall back to English for a name longer than 5 characters | lib/aoe4-build-order/abbasid-data.test.ts:45 |
| lib/aoe4-build-order/abbasid-data.test.ts:44 | as above | lib/aoe4-build-order/abbasid-data.test.ts:44 |
| lib/aoe4-build-order/abbasid-data.test.ts:45 | as above | lib/aoe4-build-order/abbasid-data.test.ts:45 |
| lib/aoe4-build-order/abbasid-data.test.ts:50 | see claim row | see row |
| claim lib/aoe4-build-order/abbasid-data.test.ts:50 passes the civ rules schema | data-schema.ts:107 `upgradeTargets: z.array(z.string())` | lib/aoe4-build-order/abbasid-data.test.ts:52 |
| lib/aoe4-build-order/abbasid-data.test.ts:52 | as above | lib/aoe4-build-order/abbasid-data.test.ts:52 |
| lib/aoe4-build-order/abbasid-data.test.ts:55 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:55 every hand value has a source | rules/abbasid.json `age.source` key renamed (and set to `""` in a second break) | lib/aoe4-build-order/abbasid-data.test.ts:62 (renamed), lib/aoe4-build-order/abbasid-data.test.ts:63 (empty) |
| claim lib/aoe4-build-order/abbasid-data.test.ts:55 every hand value has a verified flag | rules/abbasid.json `age.unverified` set to `"yes"` | lib/aoe4-build-order/abbasid-data.test.ts:64 |
| lib/aoe4-build-order/abbasid-data.test.ts:62 | as above (renamed key) | lib/aoe4-build-order/abbasid-data.test.ts:62 |
| lib/aoe4-build-order/abbasid-data.test.ts:63 | as above (empty source) | lib/aoe4-build-order/abbasid-data.test.ts:63 |
| lib/aoe4-build-order/abbasid-data.test.ts:64 | as above | lib/aoe4-build-order/abbasid-data.test.ts:64 |
| lib/aoe4-build-order/abbasid-data.test.ts:69 | rules/abbasid.json `supply.town-center` deleted (8 hand values) | lib/aoe4-build-order/abbasid-data.test.ts:69 |
| lib/aoe4-build-order/abbasid-data.test.ts:72 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:72 starts at age 1 | rules/abbasid.json `startingState.age.value` 2 | lib/aoe4-build-order/abbasid-data.test.ts:74 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:72 a capital town center that supplies | rules/abbasid.json starting buildings gain `house`; and `supply.capital-town-center` deleted | lib/aoe4-build-order/abbasid-data.test.ts:75 (buildings), lib/aoe4-build-order/abbasid-data.test.ts:78 (supply) |
| claim lib/aoe4-build-order/abbasid-data.test.ts:72 a single scout | rules/abbasid.json `units` `{scout: 2}` | lib/aoe4-build-order/abbasid-data.test.ts:76 |
| lib/aoe4-build-order/abbasid-data.test.ts:74 | as the age claim | lib/aoe4-build-order/abbasid-data.test.ts:74 |
| lib/aoe4-build-order/abbasid-data.test.ts:75 | as the buildings break | lib/aoe4-build-order/abbasid-data.test.ts:75 |
| lib/aoe4-build-order/abbasid-data.test.ts:76 | as the scout break | lib/aoe4-build-order/abbasid-data.test.ts:76 |
| lib/aoe4-build-order/abbasid-data.test.ts:78 | as the supply break | lib/aoe4-build-order/abbasid-data.test.ts:78 |
| lib/aoe4-build-order/abbasid-data.test.ts:81 | rules/abbasid.json adds a `supply.villager` row (a unit) | lib/aoe4-build-order/abbasid-data.test.ts:81 |
| lib/aoe4-build-order/abbasid-data.test.ts:83 | rules/abbasid.json adds a `supply.house-of-wisdom` row | lib/aoe4-build-order/abbasid-data.test.ts:83 |
| lib/aoe4-build-order/abbasid-data.test.ts:86 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:86 no effects | rules/abbasid.json `effects` gets a row | lib/aoe4-build-order/abbasid-data.test.ts:87 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:86 no upgrade targets | rules/abbasid.json `upgradeTargets` gets a row; and data.ts:196 the map gets a row | lib/aoe4-build-order/abbasid-data.test.ts:88 (file), lib/aoe4-build-order/abbasid-data.test.ts:89 (map) |
| lib/aoe4-build-order/abbasid-data.test.ts:87 | as above | lib/aoe4-build-order/abbasid-data.test.ts:87 |
| lib/aoe4-build-order/abbasid-data.test.ts:88 | as above | lib/aoe4-build-order/abbasid-data.test.ts:88 |
| lib/aoe4-build-order/abbasid-data.test.ts:89 | as above | lib/aoe4-build-order/abbasid-data.test.ts:89 |
| lib/aoe4-build-order/abbasid-data.test.ts:94 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:94 age 1 in both indexes | data.ts:154 override not applied; data.ts:177 raw entry pushed into `byBaseId` | lib/aoe4-build-order/abbasid-data.test.ts:97 (not applied), lib/aoe4-build-order/abbasid-data.test.ts:98 (`byBaseId` only raw) |
| claim lib/aoe4-build-order/abbasid-data.test.ts:94 the imported file keeps its upstream age | data.ts:154 override applied in place; and abbasid.json `house-of-wisdom-2` age set to 1 | lib/aoe4-build-order/abbasid-data.test.ts:96 |
| lib/aoe4-build-order/abbasid-data.test.ts:96 | as above | lib/aoe4-build-order/abbasid-data.test.ts:96 |
| lib/aoe4-build-order/abbasid-data.test.ts:97 | data.ts:154 `return entries` | lib/aoe4-build-order/abbasid-data.test.ts:97 |
| lib/aoe4-build-order/abbasid-data.test.ts:98 | data.ts:177 raw entry pushed into `byBaseId` | lib/aoe4-build-order/abbasid-data.test.ts:98 |
| lib/aoe4-build-order/abbasid-data.test.ts:101 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:101 replaces the tier with the overridden age in `byBaseId` | data.ts:154 age fixed to 1 for any value | lib/aoe4-build-order/abbasid-data.test.ts:106 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:101 and in `byId` | data.ts:175 raw entry set in `byId` (rerun alone with `-t`) | lib/aoe4-build-order/abbasid-data.test.ts:108 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:101 without editing the snapshot object | data.ts:154 override applied in place | lib/aoe4-build-order/abbasid-data.test.ts:109 |
| lib/aoe4-build-order/abbasid-data.test.ts:106 | data.ts:154 age fixed to 1 | lib/aoe4-build-order/abbasid-data.test.ts:106 |
| lib/aoe4-build-order/abbasid-data.test.ts:108 | data.ts:175 raw entry in `byId` (alone) | lib/aoe4-build-order/abbasid-data.test.ts:108 |
| lib/aoe4-build-order/abbasid-data.test.ts:109 | data.ts:154 in place | lib/aoe4-build-order/abbasid-data.test.ts:109 |
| lib/aoe4-build-order/abbasid-data.test.ts:111 | data.ts:177 `tiers.push({ ...entry })` (separate copies in the two indexes) | lib/aoe4-build-order/abbasid-data.test.ts:111 |
| lib/aoe4-build-order/abbasid-data.test.ts:114 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:114 every tier of a baseId that has several | data.ts:154 override only the first tier of each baseId | lib/aoe4-build-order/abbasid-data.test.ts:121 |
| lib/aoe4-build-order/abbasid-data.test.ts:117 | english.json `man-at-arms` reduced to one tier | lib/aoe4-build-order/abbasid-data.test.ts:117 |
| lib/aoe4-build-order/abbasid-data.test.ts:121 | data.ts:154 first tier only | lib/aoe4-build-order/abbasid-data.test.ts:121 |
| lib/aoe4-build-order/abbasid-data.test.ts:123 | data.ts:175 raw entry in `byId` | lib/aoe4-build-order/abbasid-data.test.ts:123 |
| lib/aoe4-build-order/abbasid-data.test.ts:127 | see claim row | see row |
| claim lib/aoe4-build-order/abbasid-data.test.ts:127 throws for a key that names no baseId | data.ts:151 `continue` instead of the throw; and message changed to `unknown override` | lib/aoe4-build-order/abbasid-data.test.ts:130 |
| lib/aoe4-build-order/abbasid-data.test.ts:130 | as above | lib/aoe4-build-order/abbasid-data.test.ts:130 |
| lib/aoe4-build-order/abbasid-data.test.ts:133 | see claim row | see row |
| claim lib/aoe4-build-order/abbasid-data.test.ts:133 English entries keep their snapshot ages | data.ts:154 every `villager` entry set to age 2; and rules/english.json gains `entryAgeOverrides: {}` | lib/aoe4-build-order/abbasid-data.test.ts:136 (age), lib/aoe4-build-order/abbasid-data.test.ts:134 (field) |
| lib/aoe4-build-order/abbasid-data.test.ts:134 | rules/english.json gains `entryAgeOverrides: {}` | lib/aoe4-build-order/abbasid-data.test.ts:134 |
| lib/aoe4-build-order/abbasid-data.test.ts:136 | data.ts:154 villager age shifted | lib/aoe4-build-order/abbasid-data.test.ts:136 |
| lib/aoe4-build-order/abbasid-data.test.ts:140 | see rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:140 rejected by the schema, each case | data-schema.ts:110, per row below | lib/aoe4-build-order/abbasid-data.test.ts:147 |
| lib/aoe4-build-order/abbasid-data.test.ts:141 | data-schema.ts:110 `.min(0)` | lib/aoe4-build-order/abbasid-data.test.ts:147 (row zero) |
| lib/aoe4-build-order/abbasid-data.test.ts:142 | data-schema.ts:110 `.max(5)` | lib/aoe4-build-order/abbasid-data.test.ts:147 (row five) |
| lib/aoe4-build-order/abbasid-data.test.ts:143 | data-schema.ts:110 `.int()` removed | lib/aoe4-build-order/abbasid-data.test.ts:147 (row non-integer) |
| lib/aoe4-build-order/abbasid-data.test.ts:144 | data-schema.ts:110 `source` made optional | lib/aoe4-build-order/abbasid-data.test.ts:147 (row missing source) |
| lib/aoe4-build-order/abbasid-data.test.ts:147 | the four row breaks | lib/aoe4-build-order/abbasid-data.test.ts:147 |
| lib/aoe4-build-order/abbasid-data.test.ts:150 | see claim row | see row |
| claim lib/aoe4-build-order/abbasid-data.test.ts:150 accepted when absent | data-schema.ts:110 `.optional()` removed | lib/aoe4-build-order/abbasid-data.test.ts:152 |
| lib/aoe4-build-order/abbasid-data.test.ts:151 | rules/english.json gains `entryAgeOverrides: {}` | lib/aoe4-build-order/abbasid-data.test.ts:151 |
| lib/aoe4-build-order/abbasid-data.test.ts:152 | `.optional()` removed | lib/aoe4-build-order/abbasid-data.test.ts:152 |
| lib/aoe4-build-order/abbasid-data.test.ts:157 | see claim rows | see rows |
| claim lib/aoe4-build-order/abbasid-data.test.ts:157 abbasid returns the empty set | civ-rules.ts:29 `Object.freeze({})` | lib/aoe4-build-order/abbasid-data.test.ts:158 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:157 english returns the empty set | civ-rules.ts:28 `Object.freeze({})` | lib/aoe4-build-order/abbasid-data.test.ts:159 |
| lib/aoe4-build-order/abbasid-data.test.ts:158 | civ-rules.ts:29 | lib/aoe4-build-order/abbasid-data.test.ts:158 |
| lib/aoe4-build-order/abbasid-data.test.ts:159 | civ-rules.ts:28 | lib/aoe4-build-order/abbasid-data.test.ts:159 |
| lib/aoe4-build-order/effects.test.ts:120 | see claim rows | see rows |
| claim lib/aoe4-build-order/effects.test.ts:120 applies a researched effect that selects the target | effects.ts:124 `selects` returns false | lib/aoe4-build-order/effects.test.ts:121 |
| claim lib/aoe4-build-order/effects.test.ts:120 skips one with no select | effects.ts:121 a missing `select` returns true | lib/aoe4-build-order/effects.test.ts:122 |
| lib/aoe4-build-order/effects.test.ts:121 | effects.ts:124 `return false` | lib/aoe4-build-order/effects.test.ts:121 |
| lib/aoe4-build-order/effects.test.ts:122 | effects.ts:121 missing select selects all | lib/aoe4-build-order/effects.test.ts:122 |
| lib/aoe4-build-order/check-freshness.test.ts:102 | see claim rows | see rows |
| claim lib/aoe4-build-order/check-freshness.test.ts:102 fresh with identical content for both civs | check-freshness.mjs:62 `CIV_CODES.english` for every civ | lib/aoe4-build-order/check-freshness.test.ts:105 |
| claim lib/aoe4-build-order/check-freshness.test.ts:102 at a different upstream commit | check-freshness.mjs:73 message drops the upstream sha | lib/aoe4-build-order/check-freshness.test.ts:106 |
| claim lib/aoe4-build-order/check-freshness.test.ts:102 fetching each kind once | check-freshness.mjs:54 loop over `[...KINDS, ...KINDS]` | lib/aoe4-build-order/check-freshness.test.ts:109 |
| claim lib/aoe4-build-order/check-freshness.test.ts:102 at the returned sha | check-freshness.mjs:55 `rawKindUrl` at the pinned commit | lib/aoe4-build-order/check-freshness.test.ts:109 |
| lib/aoe4-build-order/check-freshness.test.ts:126 | see claim rows | see rows |
| claim lib/aoe4-build-order/check-freshness.test.ts:126 names only the Abbasid civ | check-freshness.mjs:66 label fixed to `english` | lib/aoe4-build-order/check-freshness.test.ts:131 |
| claim lib/aoe4-build-order/check-freshness.test.ts:126 does not name English | check-freshness.mjs:64 `if (true)` (every civ listed as stale) | lib/aoe4-build-order/check-freshness.test.ts:133 |
| lib/aoe4-build-order/check-freshness.test.ts:130 | check-freshness.mjs:76 `EXIT_FRESH` for stale | lib/aoe4-build-order/check-freshness.test.ts:130 |
| lib/aoe4-build-order/check-freshness.test.ts:131 | check-freshness.mjs:66 label `english` | lib/aoe4-build-order/check-freshness.test.ts:131 |
| lib/aoe4-build-order/check-freshness.test.ts:132 | check-freshness.mjs:39 `removed` part dropped | lib/aoe4-build-order/check-freshness.test.ts:132 |
| lib/aoe4-build-order/check-freshness.test.ts:133 | check-freshness.mjs:64 `if (true)` | lib/aoe4-build-order/check-freshness.test.ts:133 |
| lib/aoe4-build-order/check-freshness.test.ts:136 | see claim rows | see rows |
| claim lib/aoe4-build-order/check-freshness.test.ts:136 names the English civ | check-freshness.mjs:61 skip `english` | lib/aoe4-build-order/check-freshness.test.ts:143 |
| claim lib/aoe4-build-order/check-freshness.test.ts:136 names the Abbasid civ | check-freshness.mjs:61 skip `abbasid` | lib/aoe4-build-order/check-freshness.test.ts:144 |
| lib/aoe4-build-order/check-freshness.test.ts:142 | check-freshness.mjs:76 `EXIT_FRESH` for stale | lib/aoe4-build-order/check-freshness.test.ts:142 |
| lib/aoe4-build-order/check-freshness.test.ts:143 | check-freshness.mjs:61 skip `english` | lib/aoe4-build-order/check-freshness.test.ts:143 |
| lib/aoe4-build-order/check-freshness.test.ts:144 | check-freshness.mjs:61 skip `abbasid` | lib/aoe4-build-order/check-freshness.test.ts:144 |
| lib/aoe4-build-order/check-freshness.test.ts:159 | see claim rows | see rows |
| claim lib/aoe4-build-order/check-freshness.test.ts:159 a civ is also stale | check-freshness.mjs:33 `compareSnapshot` never stale | lib/aoe4-build-order/check-freshness.test.ts:161 |
| claim lib/aoe4-build-order/check-freshness.test.ts:159 unreachable beats stale | check-freshness.mjs:58 catch returns `EXIT_STALE`; stated choice, alternative: stale code wins over unreachable | lib/aoe4-build-order/check-freshness.test.ts:163 |
| lib/aoe4-build-order/check-freshness.test.ts:161 | check-freshness.mjs:33 never stale | lib/aoe4-build-order/check-freshness.test.ts:161 |
| lib/aoe4-build-order/check-freshness.test.ts:163 | check-freshness.mjs:58 `EXIT_STALE` | lib/aoe4-build-order/check-freshness.test.ts:163 |
| lib/aoe4-build-order/check-freshness.test.ts:168 | see claim rows | see rows |
| claim lib/aoe4-build-order/check-freshness.test.ts:168 keeps only entries whose civs include the code | snapshot-source.mjs:23 `return entries` | lib/aoe4-build-order/check-freshness.test.ts:170 |
| claim lib/aoe4-build-order/check-freshness.test.ts:168 in order | snapshot-source.mjs:23 `.reverse()` | lib/aoe4-build-order/check-freshness.test.ts:170 |
| claim lib/aoe4-build-order/check-freshness.test.ts:168 including an entry listing two civs | snapshot-source.mjs:23 `civs.length === 1 && includes`; and `civs[0] === code` | lib/aoe4-build-order/check-freshness.test.ts:170 |
| lib/aoe4-build-order/check-freshness.test.ts:170 | `civs[0] === code` | lib/aoe4-build-order/check-freshness.test.ts:170 |
| lib/aoe4-build-order/check-freshness.test.ts:171 | snapshot-source.mjs:23 drop two-civ entries for `ab` only | lib/aoe4-build-order/check-freshness.test.ts:171 |
| lib/aoe4-build-order/check-freshness.test.ts:174 | see claim row | see row |
| claim lib/aoe4-build-order/check-freshness.test.ts:174 `CIV` and `filterEnglish` no longer exported | snapshot-source.mjs adds `export const CIV`; and `export const filterEnglish` | lib/aoe4-build-order/check-freshness.test.ts:176 (CIV), lib/aoe4-build-order/check-freshness.test.ts:177 (filterEnglish) |
| lib/aoe4-build-order/check-freshness.test.ts:176 | `export const CIV = 'en'` added | lib/aoe4-build-order/check-freshness.test.ts:176 |
| lib/aoe4-build-order/check-freshness.test.ts:177 | `export const filterEnglish` added | lib/aoe4-build-order/check-freshness.test.ts:177 |
| lib/aoe4-build-order/check-freshness.test.ts:209 | check-freshness.mjs and refresh-snapshot.mjs gain a `const REPO` / `function filterCiv` line in a comment; the row for each file fails | lib/aoe4-build-order/check-freshness.test.ts:209 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:89 | see claim rows | see rows |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:89 one file per civ | refresh-snapshot.mjs:56 abbasid file not written | lib/aoe4-build-order/refresh-snapshot.test.ts:96 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:89 entries in upstream order | refresh-snapshot.mjs:46 `.reverse()` | lib/aoe4-build-order/refresh-snapshot.test.ts:95 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:89 one shared source block | refresh-snapshot.mjs:46 Abbasid `fetchedAt` differs | lib/aoe4-build-order/refresh-snapshot.test.ts:98 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:95 | refresh-snapshot.mjs:46 `.reverse()` | lib/aoe4-build-order/refresh-snapshot.test.ts:95 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:96 | refresh-snapshot.mjs:46 Abbasid drops two-code entries | lib/aoe4-build-order/refresh-snapshot.test.ts:96 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:97 | refresh-snapshot.mjs:37 `patchSource: 'x'` | lib/aoe4-build-order/refresh-snapshot.test.ts:97 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:98 | refresh-snapshot.mjs:46 Abbasid `fetchedAt: 'x'` | lib/aoe4-build-order/refresh-snapshot.test.ts:98 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:99 | refresh-snapshot.mjs:57 line text `wrote ${civ}:` | lib/aoe4-build-order/refresh-snapshot.test.ts:99 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:105 | see claim rows | see rows |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:105 refuses (exit 1) | refresh-snapshot.mjs:51 `code: 0` | lib/aoe4-build-order/refresh-snapshot.test.ts:110 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:105 prints nothing on stdout | refresh-snapshot.mjs:51 `stdout: ['x']` | lib/aoe4-build-order/refresh-snapshot.test.ts:111 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:105 one line per hit | refresh-snapshot.mjs:51 `found.slice(0, 1)` | lib/aoe4-build-order/refresh-snapshot.test.ts:112 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:105 naming the civ | refresh-snapshot.mjs:17 civ omitted; and civ code `en` instead of the id | lib/aoe4-build-order/refresh-snapshot.test.ts:112 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:105 writes no file | refresh-snapshot.mjs:51 English written before the refusal | lib/aoe4-build-order/refresh-snapshot.test.ts:117 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:120 | see claim rows | see rows |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:120 refuses an Abbasid-only unknown key | refresh-snapshot.mjs:16 unknown keys checked only for English | lib/aoe4-build-order/refresh-snapshot.test.ts:124 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:120 leaves English untouched | refresh-snapshot.mjs:51 English written before the refusal | lib/aoe4-build-order/refresh-snapshot.test.ts:126 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:124 | refresh-snapshot.mjs:16 only English checked | lib/aoe4-build-order/refresh-snapshot.test.ts:124 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:125 | refresh-snapshot.mjs:17 civ omitted from the line | lib/aoe4-build-order/refresh-snapshot.test.ts:125 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:129 | see claim row | see row |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:129 names both civs for an entry with both codes | refresh-snapshot.mjs:16 Abbasid unknown keys skipped | lib/aoe4-build-order/refresh-snapshot.test.ts:134 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:133 | refresh-snapshot.mjs:51 `code: 0` | lib/aoe4-build-order/refresh-snapshot.test.ts:133 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:134 | refresh-snapshot.mjs:16 Abbasid unknown keys skipped | lib/aoe4-build-order/refresh-snapshot.test.ts:134 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:141 | see claim row | see row |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:141 does not refuse an extra key on another civ | refresh-snapshot.mjs:49 also check the raw upstream entries | lib/aoe4-build-order/refresh-snapshot.test.ts:145 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:146 | refresh-snapshot.mjs:56 English file written with all upstream units | lib/aoe4-build-order/refresh-snapshot.test.ts:146 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:149 | see rows | see rows |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:149 a civ with no entries is refused, each civ | refresh-snapshot.mjs:19 emptiness checked only for Abbasid (row Abbasid) and only for English (row English) | lib/aoe4-build-order/refresh-snapshot.test.ts:155 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:149 writes nothing | refresh-snapshot.mjs:51 English written before the refusal | lib/aoe4-build-order/refresh-snapshot.test.ts:158 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:150 | refresh-snapshot.mjs:19 emptiness checked only for Abbasid | lib/aoe4-build-order/refresh-snapshot.test.ts:155 (row English) |
| lib/aoe4-build-order/refresh-snapshot.test.ts:151 | refresh-snapshot.mjs:19 emptiness checked only for English | lib/aoe4-build-order/refresh-snapshot.test.ts:155 (row Abbasid) |
| lib/aoe4-build-order/refresh-snapshot.test.ts:155 | refresh-snapshot.mjs:51 `code: 0` | lib/aoe4-build-order/refresh-snapshot.test.ts:155 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:156 | refresh-snapshot.mjs:51 `stdout: ['x']` | lib/aoe4-build-order/refresh-snapshot.test.ts:156 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:157 | refresh-snapshot.mjs:20 message uses the civ id, not the code | lib/aoe4-build-order/refresh-snapshot.test.ts:157 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:175 | see claim rows | see rows |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:175 overwrites the existing file whole | refresh-snapshot.mjs:56 write only when the file is absent | lib/aoe4-build-order/refresh-snapshot.test.ts:179 |
| claim lib/aoe4-build-order/refresh-snapshot.test.ts:175 instead of merging | refresh-snapshot.mjs:56 old units prepended to the new (the merge alternative as a working implementation) | lib/aoe4-build-order/refresh-snapshot.test.ts:179 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:178 | refresh-snapshot.mjs:59 `code: 1` on success | lib/aoe4-build-order/refresh-snapshot.test.ts:178 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:179 | merge break above | lib/aoe4-build-order/refresh-snapshot.test.ts:179 |

## Codegen, build, lint

- Codegen: `commands.codegen` is empty; none run.
- Build: `npx next build` succeeded at the first commit state (before the test-only edits that followed). The tests-only changes after it did not touch production code.
- Lint: `npx tsc --noEmit` clean and `npm run lint:dup` 0 clones at the final tip; the full `npm test` passes at the final tip (counts above).
- Real refresh: `NODE_USE_ENV_PROXY=1 node data/aoe4-build-order/refresh-snapshot.mjs 4152ba70724e8561c919032e6f0d3c5fbbd26c59 17.1.12388 https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/` with `api.github.com` and `raw.githubusercontent.com` allowed ran once and wrote both files. `git diff` of `english.json` changes only `source.fetchedAt`. The Abbasid snapshot has `scout-1`, `capital-town-center-1`, `town-center-1`, `house-1` (all age 1, civs `["ab"]`) and `house-of-wisdom-2` at age 2.
- Installed Node matched the repo's `nvm use 24` setup; no version mismatch seen.
- Acceptance specs: none added or edited.

## Invariant check

- A1 (game numbers from versioned data): upheld; Abbasid costs come from the snapshot, hand values from `rules/abbasid.json`.
- A2 (resources never negative): no payment code touched.
- A3 (same input, same timings): upheld; `buildGameData` stays deterministic and the data is frozen; the override applies on copies.

## Unverified assumptions added

None added to the ticket. One data fact surfaced and handled with real data: the real Abbasid snapshot has two technology effects without `select` (`city-planning-2` and `public-libraries-4`, both `hitpoints`), which the old snapshot schema rejected. The schema, the `SnapshotEffect` type and `selects` now allow a missing `select` (covered by `effects.test.ts:120-122` and `abbasid-snapshot.test.ts:19`). This is in code the ticket's Scope did not name, but it is the only way "its snapshot file passes `snapshotFileSchema`" can hold.

## Defects fixed in code this ticket adds or changes

- `data-schema.ts` / `data.ts` / `effects.ts`: an upstream effect with no `select` failed the snapshot schema and would have thrown in `selects`; covered as above.
- A first draft of the freshness check built the HEAD message per civ; reworked to one upstream fetch (covered by `check-freshness.test.ts:109`).

## Out-of-scope findings

- The `rules/abbasid.json` sources do not name a page and a date read: this session has no web access (curl and wget are barred), so every Abbasid hand value is `unverified: true` and its `source` says plainly that it follows the design's Layouts value and was not read from a page. No design value was contradicted. The design's House of Wisdom row says `unverified: false`; I wrote `true` because no source was read, per the ticket's rule. A follow-up should read the pages and set `source` and, where confirmed, `unverified` (owner or a session with web access).
- `README.md` Known data gaps does not mention the two hitpoints effects with no `select`; left alone as it is not a gap that affects results.
- `REPO.md` Repo notes CI behavior still says "compares the English AoE4 snapshot with upstream"; the ticket's `On merge` field covers it, so I did not edit REPO.md.

## Verdict

verdict: needs_review
tip: 9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2
