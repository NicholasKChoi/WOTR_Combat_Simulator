# SGS-268 implementer report 5

- Ticket: SGS-268 (Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units), risk high
- Branch: `sgs-268-wing-gating-grants`, one commit on `origin/main` (51814b3, which has SGS-266)
- Tip: `5b63a20abfb751b542d5cfe838517490ced04cb7`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-268-wing-gating-grants`
- First pass. No Rework section. The checkout did not exist before the `checkout.sh task` call, so no pre-call record or own-commit check was needed (common.md Skips).
- Prerequisites: Node 24 through `commands.shellSetup`, node_modules through `link-node-modules.sh`, Chromium through `acceptance:setup`. All present.

## Files touched

- `lib/aoe4-build-order/model.ts`: new `StepWaitDetail` variant `{ kind: 'research'; tech: WaitBuilding }`, and the doc comment updated to match.
- `lib/aoe4-build-order/wait-detail.ts`: new `techWait(state, baseId)`. `waitReasonOf` maps `research` to `prerequisite`, `waitTargetKey` returns `research:<baseId>`, and `waitDetailText` returns the tech name.
- `lib/aoe4-build-order/research.ts`:
  - `unmetRequirement`: the gate in `researchHandler`, placed after the age check and before the building check. It reserves nothing.
  - `grantUnits`: called in `researchItem.complete` after `advanceAge` and before `markCompleted`.
  - The `researchHandler` doc comment now states the check order.
- `lib/aoe4-build-order/simulate.ts`: new `EngineState.spawn(entry, at)` member, set in `createEngine` beside `schedule`. It calls `spawnUnit`.
- `lib/aoe4-build-order/data.ts`: `CivData.techRequires?` and `CivData.researchGrants?`, plus the load checks `checkTechRequires` and `checkResearchGrants` called by `buildGameData`. Doc comments updated.
- `lib/aoe4-build-order/data-schema.ts`: `civRulesFileSchema` gains `techRequires` (hand value string) and `researchGrants` (hand value record of int ≥ 1).
- `data/aoe4-build-order/rules/abbasid.json`: 12 `techRequires` rows and 4 `researchGrants` rows. `military-wing-4` is `unverified: true`. The sources cite the wing descriptions in the snapshot.
- `docs/api/openapi.json`: new closed `research` variant of `StepWaitDetail` (requires `kind` and `tech`, every property described), and the union description updated. `info.version` stays 2.13.0.
- `docs/aoe4-build-order.md`: the loader bullet, the unverified list, the Model rules check order, Priority (reserves nothing), the research check order, and the completion order with grants (in two places).
- `docs/aoe4-build-order-format.md`: the `prerequisite` row, the check-order sentence, the new `research` row in the wait-details table, target matching, and the `prerequisite` count sentence.
- `data/aoe4-build-order/README.md`: the file-table row and a new paragraph on `techRequires` and `researchGrants` after the `entryAgeOverrides` paragraph.
- `lib/aoe4-build-order/README.md`: the `research.ts` bullet (gate and grants) and the `wait-detail.ts` builder list (`techWait`). The ARCHITECTURE.md "AoE4 wait wording" row names "the detail builders" without listing them, so it is left unchanged.
- `lib/aoe4-build-order/research-gate.test.ts` (new): simulation tests of the gate and the grants.
- `lib/aoe4-build-order/abbasid-data.test.ts`: data and load-error tests, and the hand-value count.
- `lib/aoe4-build-order/wait-detail.test.ts`: `research` rows and the `techWait` tests.
- `acceptance/aoe4-simulate-api-contract.spec.ts`: the kind list and the `DetailKeys` tuple gain `research`.

The engine-provided spawn member is named **`spawn`** (`EngineState.spawn(entry: SnapshotEntry, at: BuildingInstance): void`).

## Tests run

- New and changed unit test files (`research-gate.test.ts`, `wait-detail.test.ts`, `abbasid-data.test.ts`): 110 passed, 0 failed.
- `npm test` (full suite): 137 files passed, 1 skipped; 4492 tests passed, 2 skipped. The 2 skips are the `blob-build-store.live.test.ts` tests that REPO.md Tooling gaps names (no live Blob store).
- Invariants the tests encode:
  - The gate is a `prerequisite` wait with a `research` detail. It is checked after the age and before the building, and it reserves nothing (A2: an order still pays).
  - The gated step starts at the exact instant the wing completes.
  - A wing never researched leaves the step stuck to the horizon with only `step-stuck`.
  - Techs with no row, and a gated tech whose wing is met, give a result equal to the same run with `techRequires` removed.
  - Grants land at the completion instant at the `resolveUnitEntry` tiers, ignore supply, add to `population`, and appear in `unitsProduced`.
  - Each `military-wing-N` row lands on its own entry. A Feudal `military-wing-2` both advances the age to Castle and adds camel riders at that one instant.
  - A later unit upgrade converts granted units. Repeat runs are equal (A3).
  - The data rows are pinned, the load errors cover both sides of `techRequires`, and the schema rejects bad counts and missing hand fields. English `GameData` has neither field.
- Acceptance spec edited: `acceptance/aoe4-simulate-api-contract.spec.ts`.
  - Command: `bash run.sh <checkout> "bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 500 npx playwright test acceptance/aoe4-simulate-api-contract.spec.ts"`
  - Result: 80 passed, 0 failed, 0 skipped.
- I wrote no acceptance spec for the "Over the real route" criterion. No criterion names a harness spec, so acceptance-test owns it.

## Pre-existing tests edited

- `acceptance/aoe4-simulate-api-contract.spec.ts`, "every StepWaitDetail variant is closed, requires every property and is tagged by a kind const": the expected kind list gains `'research'` after `'building-busy'`. Rule: Existing tests bullet 1 (a test that pins the set of `StepWaitDetail` kinds gains the new one).
- `acceptance/aoe4-simulate-api-contract.spec.ts`, `stepWaitDetailVariants`, the tuple read by "StepWaitDetail variant keys match the schema variants": it gains `DetailKeys<'research'>` and `{ kind: true, tech: true }`. Same rule.
- `lib/aoe4-build-order/wait-detail.test.ts`, the `waitDetailText` table: added the row "a required tech, by its name alone". Rule: Existing tests bullet 2.
- `lib/aoe4-build-order/wait-detail.test.ts`, the `waitReasonOf and waitTargetKey` table: added the `research` row. Same rule.
- `lib/aoe4-build-order/abbasid-data.test.ts`, "gives every hand value a source and a verified flag": `toHaveLength(9)` becomes `toHaveLength(25)`. This ticket adds 16 hand values (12 + 4). Rule: Existing tests bullet 3. Sibling M19 tickets also change this count, so a merge conflict here is mechanical.
- Not edited: `acceptance/aoe4-simulate-api-waits.spec.ts:255` (`secondsByReason`) maps kinds by hand. It runs English builds only, so no `research` detail reaches it. It keeps its assertions, per the rule that any other test keeps its assertion.

## Doc claims

Each claim is followed by the code or test that makes it true.

- `docs/aoe4-build-order.md` loader bullet: "`techRequires` maps a tech `baseId` to the `baseId` of the tech that must be researched before it (each Abbasid wing's techs to that wing), and `researchGrants` maps a tech entry `id` to the units, by unit `baseId` and count, that its completion spawns (the four Military Wing entries). The loader throws for a `techRequires` key or value that is no technology `baseId`, a `researchGrants` key that is no entry `id`, and a granted `baseId` that is no unit. English has neither field."
  - `data.ts:checkTechRequires`, `data.ts:checkResearchGrants`, `rules/abbasid.json`, `rules/english.json` (neither key).
- `docs/aoe4-build-order.md` unverified list: "... the Abbasid `military-wing-4` grant ... are labeled unverified."
  - `rules/abbasid.json` `researchGrants.military-wing-4.unverified: true`.
- `docs/aoe4-build-order.md` Model rules: "runs the checks of the step's action in order (an age, then, for `research`, a required tech not yet researched, then a missing building, ...)" and "such as the age, the required tech, the building, ...".
  - `research.ts:researchHandler` (lines 77-89).
- `docs/aoe4-build-order.md` Priority: "A step waiting ... on an age, on a required tech or on a building instance that does not exist reserves nothing".
  - The gate return in `researchHandler` has no `reserve`.
- `docs/aoe4-build-order.md` research: "It checks, in order: an entry of the tech is at or below the current age, the tech its `techRequires` row names (if any) has been researched, a candidate building has an instance, ...".
  - `researchHandler`.
- Same section: "A step waiting on its required tech waits on `prerequisite` with a `research` detail naming that tech, and starts at the instant that tech's research completes if the later checks pass then; a required tech never researched leaves it `waiting` at the horizon with the `step-stuck` warning."
  - `researchHandler` + `techWait`; `simulate.ts:stepStuckWarning`.
  - Tests: `research-gate.test.ts` "starts at the instant ..." and "stays waiting to the horizon ...".
- Same section: "When its entry `id` has a `researchGrants` row, the completion also spawns the row's units at the instance that researched it, at the same instant, in the row's order: each at the unit's highest researched tier, else its lowest-age entry (Tiers), counted in population even past supply (no supply check and no `population` wait) and recorded in `unitsProduced` like a produced unit."
  - `research.ts:grantUnits` (the `Object.entries` order, `resolveUnitEntry`, `state.population +=`, `state.spawn(unit, at)`), `simulate.ts:spawnUnit` → `recordUnits`.
- Same section: "The completion runs, in order: record the research (entry `id`, unit conversion, `baseId`), add its marker, advance the age (age-up technologies), spawn the granted units, mark the step completed."
  - `research.ts:researchItem.complete` (lines 34-43).
- Same section: "It waits, reserving nothing, while no target instance exists, while no entry of the tech is at or below the current age or while its required tech is not researched".
  - `researchHandler`.
- `docs/aoe4-build-order.md` age-up tech paragraph: "... then advances the age and calls `onAgeAdvance`, then spawns the entry's `researchGrants` units, then marks the step completed."
  - `researchItem.complete`.
- `docs/aoe4-build-order-format.md` `prerequisite` row: "`research`: every tier of the tech is above the current age, or the tech its `techRequires` row names is not researched, or ..."; kinds "`age`, `research` (a required tech not researched), `building` ... or `building-busy`".
  - `researchHandler`.
- `docs/aoe4-build-order-format.md` order: "The order is an age, then, for `research`, a required tech not researched, then a missing building (all `prerequisite`; ... and a `research` whose tech is above the age reports the age even while its required tech is not researched)".
  - `researchHandler`.
  - Test: `research-gate.test.ts` "waits on the age, not the wing ...".
- `docs/aoe4-build-order-format.md` wait-details row: "`research` | `tech` (`{ baseId, name }`) | the tech of a `research` step has a `techRequires` row whose tech is not researched yet; `tech` is that required tech (for Abbasid, the House of Wisdom wing the tech belongs to). Checked after the age and before the building, and it reserves nothing".
  - `wait-detail.ts:techWait`, `researchHandler`, `rules/abbasid.json`.
- `docs/aoe4-build-order-format.md`: "for `research`, the required tech" and "`age`, `research`, `building` and `building-busy` entries count under `prerequisite`".
  - `wait-detail.ts:waitTargetKey`, `waitReasonOf`.
- `data/aoe4-build-order/README.md` table: "`entryAgeOverrides`, `techRequires` and `researchGrants`".
  - `rules/abbasid.json`.
- `data/aoe4-build-order/README.md` paragraph: "`techRequires` maps a tech baseId to the baseId of the tech that must be researched first; a `research` step of the tech waits on it, reserving nothing."
  - `researchHandler`.
- Same paragraph: "Abbasid gates each House of Wisdom wing's three techs behind that wing, as each wing's snapshot description lists them."
  - The `economic|military|culture|administration-wing-1` snapshot descriptions, and `rules/abbasid.json`.
- Same paragraph: "`researchGrants` maps a tech entry id (one tier, such as `military-wing-2`) to the units, by unit baseId and count, that spawn at the House of Wisdom instance at the instant that entry's research completes; Abbasid has a row for each Military Wing tier, the tier 4 row unverified."
  - `grantUnits` spawns at `at`, the instance that ran the research; every Military Wing entry's `producedBy` is `house-of-wisdom`.
- Same paragraph: "A `techRequires` key or value that is no technology baseId (`techRequires: unknown tech "<id>"`), a `researchGrants` key that is no entry id (`researchGrants: unknown entry "<id>"`) and a granted baseId that is no unit (`researchGrants: unknown unit "<id>"`) are load errors; the schema rejects a count that is not an integer of at least 1."
  - `data.ts` checks; `data-schema.ts` `z.number().int().min(1)`.
- `lib/aoe4-build-order/README.md`: "`research.ts`: the `research` step handler, which waits on a `techRequires` tech not yet researched and takes the first free instance of its candidate buildings, the research completion (which spawns a tech's `researchGrants` units through the engine's `spawn` member), unit upgrade conversion and the research notes." and the builder list "(`ageWait`, `buildingWait`, `busyWait`, `techWait`, ...)".
  - `research.ts`, `wait-detail.ts`.
- `docs/api/openapi.json` `StepWaitDetail`:
  - The union: "age, building, building-busy and research count under prerequisite".
  - The new variant: "A technology the research step's technology requires and that is not researched yet, such as the House of Wisdom wing an Abbasid technology belongs to."
  - The `tech` properties: "baseId of the required technology.", "Display name of the required technology from the snapshot, or the baseId when the snapshot has none." and "The required technology."
  - Backed by `waitReasonOf`, `techWait` → `named` (falls back to the baseId).
- Code comments:
  - `model.ts` `StepWaitDetail`: "`research.tech` is the tech a research step's tech requires and that is not yet researched." Backed by `researchHandler`.
  - `simulate.ts` `EngineState.spawn`: "Spawns one unit at an instance; the caller has already added its popcap to population. A member, not an import, because research.ts is loaded by this module and cannot import it back." Backed by `simulate.ts:23` importing `research.ts`, `spawnUnit` (adds only `spawnedPopulation`), and `grantUnits`.
  - `research.ts`: "Grants ignore supply: each unit adds its popcap to population even past it." Backed by `grantUnits`.
  - `research.ts`: "The tech a tech requires while it is not yet researched; undefined when the tech has no requirement or it is met." Backed by `unmetRequirement`.
  - `research.ts` `researchHandler`: "checking the age, then the tech it requires, then the building". Backed by `researchHandler`.
  - `data.ts`: the `CivData` field comments and the `buildGameData` doc ("`techRequires` rows naming an unknown tech and `researchGrants` rows naming an unknown entry or unit"). Backed by `checkTechRequires` and `checkResearchGrants`.

## Pinned outputs

None. The ticket asks no test to pin an engine output. The data rows the tests pin are the Scope's design inputs.

## Mutation checks

Built from: `at 5b63a20abfb751b542d5cfe838517490ced04cb7 56302aa1881229f1`

The checks ran in the `mutate-SGS-268` scratch (`checkout.sh scratch ... mutate-SGS-268 sgs-268-wing-gating-grants sgs-268-wing-gating-grants`). The task checkout had no uncommitted changes, so there was nothing to copy in.
- Provisioning in the scratch: `bash .../bin/link-node-modules.sh .` (the repo's lockfile-keyed install cache) and `npm run acceptance:setup`. `commands.codegen` is empty.
- Each break was applied, its test file run, and the file reset with `git checkout -- <file>` and `git diff --exit-code` before the next break.
- Unit breaks ran through a runner with `npx vitest run <file>`. B32 ran with `-t "lets a later unit upgrade"` so that module state from earlier tests could not affect it.
- The acceptance break ran as `link-node-modules && npm run acceptance:setup && timeout 500 npx playwright test acceptance/aoe4-simulate-api-contract.spec.ts`.
- `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, both before the scratch was created and after it was removed. The two match.

Breaks used:

| id | break (file:line, change) |
|---|---|
| B1 | research.ts:84 `waitingOn: 'prerequisite'` → `'resources'` |
| B2 | research.ts:84 `techWait(state, required)` → `techWait(state, step.tech)` |
| B3 | simulate.ts:992 `if (detail === null)` → `if (detail === null \|\| detail.kind === 'research')` |
| B4 | simulate.ts:1014 breakdown adds 0 seconds while `waitingFor.kind === 'research'` |
| B5 | research.ts:83 `if (required !== undefined)` → `if (false && ...)` (gate skipped) |
| B6 | research.ts:83-84 `payCost(state, costOf(entry, 1), 'research')` inserted before the gate's return (pays while gated) |
| B7 | research.ts:82-85 gate block moved after the building check at :89 (alternative: gate after the building) |
| B8 | research.ts:82-85 gate block moved before `researchEntry` at :77 (alternative: gate before the age) |
| B9 | research.ts:43 `markCompleted(state, index)` removed |
| B10 | simulate.ts:28 `SAMPLE_SECONDS = 5` → `2` |
| B11 | research.ts:52 the requirement counts as met only once its marker is before `state.time` (alternative: release at the next wake or sample, not the completion instant) |
| B12 | research.ts:84 gate returns `reserve: costOf(entry, 1)` (alternative: the gate reserves the tech's cost) |
| B13 | data/aoe4-build-order/aoe4world/abbasid.json:3380 `spearman-1` food 60 → 40 |
| B14 | research.ts:52 `return required;` (ignores `state.researched`) |
| B15 | research.ts:52 a tech with no row is gated on itself |
| B16 | research.ts:91 `costOf(entry, techRequires?.[step.tech] ? 2 : 1)` (met-row path differs) |
| B17 | research.ts:91 `costOf(entry, techRequires present and no own row ? 2 : 1)` (no-row path differs when the field exists) |
| B18 | research.ts:42 grant removed from completion, `grantUnits(state, entry, target)` after :101 (alternative: grant at payment) |
| B19 | research.ts:24 `i < count` → `i < count - 1` |
| B20 | research.ts:23 `resolveUnitEntry(baseId, state)!` → `byBaseId.get(baseId)!.at(-1)!` (alternative: highest-tier entry) |
| B21 | data/aoe4-build-order/rules/abbasid.json:34 `"scout": 1` → `2` |
| B22 | research.ts:26 `state.spawn(unit, at)` → `recordUnits(state, unit, 1)` (bypasses `spawnUnit`) |
| B23 | research.ts:100 the handler returns a `population` wait when a grant row exists and population + 4 > supply (alternative: the grant waits on supply before starting) |
| B24 | research.ts:25 `if (population + popcap > supply) return;` before the add (alternative: the grant checks supply) |
| B25 | research.ts:25 `state.population += unit.costs.popcap` removed |
| B26 | research.ts:19,22 row looked up as `${entry.baseId}-1` (alternative: one row per tech, not per entry) |
| B27 | research.ts:40 `advanceAge(...)` removed |
| B28 | research.ts:42 `grantUnits` scheduled at `state.time + 1` (alternative: grants after the completion instant) |
| B29 | research.ts:19,22 row looked up as `military-wing-${entry.age}` (rows applied to every tech) |
| B31 | research.ts:114 `record.entry.age < target.age` → `< target.age - 1` (conversion skips the granted tier) |
| B32 | research.ts:16-24 a module counter adds one unit per row on the second `grantUnits` call (differs between runs) |
| D1 | data/aoe4-build-order/rules/abbasid.json:84-88 the `improved-processing` row removed |
| D3 | data/aoe4-build-order/rules/abbasid.json:90 `boot-camp` value `military-wing` → `culture-wing` |
| D4 | data/aoe4-build-order/rules/abbasid.json:153 `military-wing-3` handcannoneer 3 → 2 |
| D5 | data/aoe4-build-order/rules/abbasid.json:135 an `economic-wing-1` grant row added |
| D6 | data/aoe4-build-order/rules/abbasid.json:163 `military-wing-4` `unverified: true` → `false` |
| D7 | data/aoe4-build-order/rules/english.json:188 `"techRequires": {}` added |
| D8 | lib/aoe4-build-order/data.ts:224 `deepFreeze(civData)` → `deepFreeze({ techRequires: {}, ...civData })` |
| D9 | data.ts:153 `[tech, required.value]` → `[required.value]` (key side unchecked) |
| D10 | data.ts:153 `[tech, required.value]` → `[tech]` (value side unchecked) |
| D11 | data.ts:163 `if (!byId.has(id))` → `if (false && ...)` |
| D12 | data.ts:167 `?.[0].type !== 'unit'` → `=== undefined` (any baseId accepted as a unit) |
| D13 | data-schema.ts:112 `.int().min(1)` → `.int().min(0)` |
| D14 | data-schema.ts:112 `.int().min(1)` → `.min(1)` |
| D15 | data-schema.ts:112 `handValue(...)` → `z.object({ value, unverified })` (no `source`) |
| D16 | data-schema.ts:111 `handValue(z.string())` → `z.object({ value, source })` (no `unverified`) |
| W1 | wait-detail.ts:119 key `research:${detail.tech.name}` (alternative: key by name, not baseId) |
| W2 | wait-detail.ts:119 key `'research'` (one key for every tech) |
| W3 | wait-detail.ts:119 key `building:${detail.tech.baseId}#` (same key as a building wait) |
| W4 | wait-detail.ts:71 `tech: { baseId, name: baseId }` (name not read from the snapshot) |
| W5 | wait-detail.ts:71 name fallback `''` instead of the baseId |
| C1 | docs/api/openapi.json:8904 `"const": "research"` → `"required-tech"` |

Results, one row per item and per claim:

| item | break | alternative substituted | failing assertion |
|---|---|---|---|
| acceptance/aoe4-simulate-api-contract.spec.ts:121 | C1 | — | acceptance/aoe4-simulate-api-contract.spec.ts:121 |
| lib/aoe4-build-order/abbasid-data.test.ts:69 | D1 | — | lib/aoe4-build-order/abbasid-data.test.ts:69 |
| lib/aoe4-build-order/abbasid-data.test.ts:160 | D3 | — | lib/aoe4-build-order/abbasid-data.test.ts:161 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:160 "each wing technology" (all 12 rows) | D1 | — | lib/aoe4-build-order/abbasid-data.test.ts:161 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:160 "behind its House of Wisdom wing" (its own wing) | D3 | another wing | lib/aoe4-build-order/abbasid-data.test.ts:161 |
| lib/aoe4-build-order/abbasid-data.test.ts:161 | D3 | — | lib/aoe4-build-order/abbasid-data.test.ts:161 |
| lib/aoe4-build-order/abbasid-data.test.ts:177 | D4 | — | lib/aoe4-build-order/abbasid-data.test.ts:178 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:177 "grants units for each Military Wing tier" | D4 | — | lib/aoe4-build-order/abbasid-data.test.ts:178 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:177 "only" (no other entry) | D5 | — | lib/aoe4-build-order/abbasid-data.test.ts:178 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:177 "the tier 4 grant unverified" | D6 | — | lib/aoe4-build-order/abbasid-data.test.ts:184 |
| lib/aoe4-build-order/abbasid-data.test.ts:178 | D4 | — | lib/aoe4-build-order/abbasid-data.test.ts:178 |
| lib/aoe4-build-order/abbasid-data.test.ts:184 | D6 | — | lib/aoe4-build-order/abbasid-data.test.ts:184 |
| lib/aoe4-build-order/abbasid-data.test.ts:192 | D7 | — | lib/aoe4-build-order/abbasid-data.test.ts:193 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:192 "absent from the English rules file" | D7 | — | lib/aoe4-build-order/abbasid-data.test.ts:193 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:192 "and its GameData" | D8 | — | lib/aoe4-build-order/abbasid-data.test.ts:194 |
| lib/aoe4-build-order/abbasid-data.test.ts:193 | D7 | — | lib/aoe4-build-order/abbasid-data.test.ts:193 |
| lib/aoe4-build-order/abbasid-data.test.ts:194 | D8 | — | lib/aoe4-build-order/abbasid-data.test.ts:194 |
| lib/aoe4-build-order/abbasid-data.test.ts:205 | D9 (row "a techRequires key that is no tech"); D10 (row "value"); D11 (row "researchGrants key"); D12 (row "granted baseId that is a building"), each failing only its own row | — | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| lib/aoe4-build-order/abbasid-data.test.ts:208 | D13 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:208 "is rejected by the rules schema" (with each row's defect) | D16 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| lib/aoe4-build-order/abbasid-data.test.ts:209 | D13 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| lib/aoe4-build-order/abbasid-data.test.ts:210 | D14 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| lib/aoe4-build-order/abbasid-data.test.ts:211 | D15 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| lib/aoe4-build-order/abbasid-data.test.ts:212 | D16 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| lib/aoe4-build-order/abbasid-data.test.ts:214 | D13 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| lib/aoe4-build-order/research-gate.test.ts:46 | B1 | — | lib/aoe4-build-order/research-gate.test.ts:47 |
| claim lib/aoe4-build-order/research-gate.test.ts:46 "waits on prerequisite" | B1 | waits on resources | lib/aoe4-build-order/research-gate.test.ts:47 |
| claim lib/aoe4-build-order/research-gate.test.ts:46 "for the wing" | B2 | names the step's own tech | lib/aoe4-build-order/research-gate.test.ts:47 |
| claim lib/aoe4-build-order/research-gate.test.ts:46 "counting every second under the research detail" | B3 | — | lib/aoe4-build-order/research-gate.test.ts:48 |
| lib/aoe4-build-order/research-gate.test.ts:47 | B1 | — | lib/aoe4-build-order/research-gate.test.ts:47 |
| lib/aoe4-build-order/research-gate.test.ts:48 | B3 | — | lib/aoe4-build-order/research-gate.test.ts:48 |
| lib/aoe4-build-order/research-gate.test.ts:49 | B4 | — | lib/aoe4-build-order/research-gate.test.ts:49 |
| lib/aoe4-build-order/research-gate.test.ts:52 | B5 | — | lib/aoe4-build-order/research-gate.test.ts:53 |
| claim lib/aoe4-build-order/research-gate.test.ts:52 "stays waiting to the horizon" | B5 | — | lib/aoe4-build-order/research-gate.test.ts:53 |
| claim lib/aoe4-build-order/research-gate.test.ts:52 "paying nothing" | B6 | pays while gated | lib/aoe4-build-order/research-gate.test.ts:54 |
| claim lib/aoe4-build-order/research-gate.test.ts:52 "with only the step-stuck warning" (on prerequisite) | B1 | — | lib/aoe4-build-order/research-gate.test.ts:53 |
| lib/aoe4-build-order/research-gate.test.ts:53 | B5 | — | lib/aoe4-build-order/research-gate.test.ts:53 |
| lib/aoe4-build-order/research-gate.test.ts:54 | B6 | — | lib/aoe4-build-order/research-gate.test.ts:54 |
| lib/aoe4-build-order/research-gate.test.ts:57 | B7 | gate after the building check | lib/aoe4-build-order/research-gate.test.ts:59 |
| claim lib/aoe4-build-order/research-gate.test.ts:57 "waits on the wing, not the building" | B7 | gate after the building check | lib/aoe4-build-order/research-gate.test.ts:59 |
| claim lib/aoe4-build-order/research-gate.test.ts:57 "when no House of Wisdom is built" | B7 | gate after the building check (differs only with no House of Wisdom) | lib/aoe4-build-order/research-gate.test.ts:59 |
| lib/aoe4-build-order/research-gate.test.ts:59 | B7 | gate after the building check | lib/aoe4-build-order/research-gate.test.ts:59 |
| lib/aoe4-build-order/research-gate.test.ts:62 | B8 | gate before the age check | lib/aoe4-build-order/research-gate.test.ts:65 |
| claim lib/aoe4-build-order/research-gate.test.ts:62 "waits on the age, not the wing, while the age is not reached" | B8 | gate before the age check | lib/aoe4-build-order/research-gate.test.ts:65 |
| claim lib/aoe4-build-order/research-gate.test.ts:62 "even with the wing in research" | B9 | — | lib/aoe4-build-order/research-gate.test.ts:64 |
| lib/aoe4-build-order/research-gate.test.ts:64 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:64 |
| lib/aoe4-build-order/research-gate.test.ts:65 | B8 | gate before the age check | lib/aoe4-build-order/research-gate.test.ts:65 |
| lib/aoe4-build-order/research-gate.test.ts:68 | B11 | release at the next wake, not the completion instant | lib/aoe4-build-order/research-gate.test.ts:72 |
| claim lib/aoe4-build-order/research-gate.test.ts:68 "starts at the instant the wing in research completes" | B11 | release at the next wake, not the completion instant | lib/aoe4-build-order/research-gate.test.ts:72 |
| claim lib/aoe4-build-order/research-gate.test.ts:68 "ending its wait there" | B3 | — | lib/aoe4-build-order/research-gate.test.ts:73 |
| lib/aoe4-build-order/research-gate.test.ts:70 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:70 |
| lib/aoe4-build-order/research-gate.test.ts:71 | B10 | — | lib/aoe4-build-order/research-gate.test.ts:71 |
| lib/aoe4-build-order/research-gate.test.ts:72 | B11 | release at the next wake | lib/aoe4-build-order/research-gate.test.ts:72 |
| lib/aoe4-build-order/research-gate.test.ts:73 | B3 | — | lib/aoe4-build-order/research-gate.test.ts:73 |
| lib/aoe4-build-order/research-gate.test.ts:76 | B12 | the gate reserves the tech's cost | lib/aoe4-build-order/research-gate.test.ts:82 |
| claim lib/aoe4-build-order/research-gate.test.ts:76 "reserves nothing: a barracks order pays its next spearman" | B12 | the gate reserves the tech's cost | lib/aoe4-build-order/research-gate.test.ts:82 |
| claim lib/aoe4-build-order/research-gate.test.ts:76 "though the bank then cannot cover the gated tech" | B13 | — | lib/aoe4-build-order/research-gate.test.ts:83 |
| lib/aoe4-build-order/research-gate.test.ts:81 | B5 | — | lib/aoe4-build-order/research-gate.test.ts:81 |
| lib/aoe4-build-order/research-gate.test.ts:82 | B12 | the gate reserves the tech's cost | lib/aoe4-build-order/research-gate.test.ts:82 |
| lib/aoe4-build-order/research-gate.test.ts:83 | B13 | — | lib/aoe4-build-order/research-gate.test.ts:83 |
| lib/aoe4-build-order/research-gate.test.ts:93 | B14 (row "a gated tech whose wing is researched"); B15 (row "a tech with no row") | — | lib/aoe4-build-order/research-gate.test.ts:93 |
| lib/aoe4-build-order/research-gate.test.ts:94 | B16 (row "a gated tech whose wing is researched"); B17 (row "a tech with no row") | — | lib/aoe4-build-order/research-gate.test.ts:94 |
| lib/aoe4-build-order/research-gate.test.ts:99 | B19 | — | lib/aoe4-build-order/research-gate.test.ts:103 |
| claim lib/aoe4-build-order/research-gate.test.ts:99 "adds 2 spearmen and 2 archers" | B19 | — | lib/aoe4-build-order/research-gate.test.ts:103 |
| claim lib/aoe4-build-order/research-gate.test.ts:99 "at the Military Wing completion instant" | B18 | grant at payment | lib/aoe4-build-order/research-gate.test.ts:102 |
| claim lib/aoe4-build-order/research-gate.test.ts:99 "at the tiers resolveUnitEntry picks" | B20 | highest-tier entry | lib/aoe4-build-order/research-gate.test.ts:103 |
| lib/aoe4-build-order/research-gate.test.ts:101 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:101 |
| lib/aoe4-build-order/research-gate.test.ts:102 | B18 | grant at payment | lib/aoe4-build-order/research-gate.test.ts:102 |
| lib/aoe4-build-order/research-gate.test.ts:103 | B19 | — | lib/aoe4-build-order/research-gate.test.ts:103 |
| lib/aoe4-build-order/research-gate.test.ts:104 | B21 | — | lib/aoe4-build-order/research-gate.test.ts:104 |
| lib/aoe4-build-order/research-gate.test.ts:105 | B22 | units recorded without spawning | lib/aoe4-build-order/research-gate.test.ts:105 |
| lib/aoe4-build-order/research-gate.test.ts:108 | B24 | the grant checks supply | lib/aoe4-build-order/research-gate.test.ts:114 |
| claim lib/aoe4-build-order/research-gate.test.ts:108 "spawns the units past supply" | B24 | the grant checks supply | lib/aoe4-build-order/research-gate.test.ts:114 |
| claim lib/aoe4-build-order/research-gate.test.ts:108 "counts them in population" | B25 | — | lib/aoe4-build-order/research-gate.test.ts:115 |
| claim lib/aoe4-build-order/research-gate.test.ts:108 "with no population wait for the grant" | B23 | the step waits on supply for the grant | lib/aoe4-build-order/research-gate.test.ts:113 |
| lib/aoe4-build-order/research-gate.test.ts:113 | B23 | the step waits on supply for the grant | lib/aoe4-build-order/research-gate.test.ts:113 |
| lib/aoe4-build-order/research-gate.test.ts:114 | B24 | the grant checks supply | lib/aoe4-build-order/research-gate.test.ts:114 |
| lib/aoe4-build-order/research-gate.test.ts:115 | B25 | — | lib/aoe4-build-order/research-gate.test.ts:115 |
| lib/aoe4-build-order/research-gate.test.ts:124 | B18 | grant at payment | lib/aoe4-build-order/research-gate.test.ts:124 |
| lib/aoe4-build-order/research-gate.test.ts:125 | B26 | one row per tech (tier 1 row for every tier) | lib/aoe4-build-order/research-gate.test.ts:125 |
| lib/aoe4-build-order/research-gate.test.ts:128 | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "adds the Feudal Age camel riders" | B26 | the tier 1 row (spearmen and archers) | lib/aoe4-build-order/research-gate.test.ts:134 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "the same completion advances the age to Castle" | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "at the instant" | B28 | grants after the completion instant | lib/aoe4-build-order/research-gate.test.ts:134 |
| lib/aoe4-build-order/research-gate.test.ts:130 | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| lib/aoe4-build-order/research-gate.test.ts:134 | B28 | grants after the completion instant | lib/aoe4-build-order/research-gate.test.ts:134 |
| lib/aoe4-build-order/research-gate.test.ts:137 | B29 | — | lib/aoe4-build-order/research-gate.test.ts:140 |
| claim lib/aoe4-build-order/research-gate.test.ts:137 "adds no unit for %s, which has no row" | B29 | rows applied to every tech | lib/aoe4-build-order/research-gate.test.ts:140 |
| lib/aoe4-build-order/research-gate.test.ts:139 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:139 |
| lib/aoe4-build-order/research-gate.test.ts:140 | B29 | — | lib/aoe4-build-order/research-gate.test.ts:140 |
| lib/aoe4-build-order/research-gate.test.ts:143 | B31 | — | lib/aoe4-build-order/research-gate.test.ts:150 |
| claim lib/aoe4-build-order/research-gate.test.ts:143 "lets a later unit upgrade convert the granted units" | B31 | — | lib/aoe4-build-order/research-gate.test.ts:150 |
| claim lib/aoe4-build-order/research-gate.test.ts:143 "the same on every run" | B32 | — | lib/aoe4-build-order/research-gate.test.ts:151 |
| lib/aoe4-build-order/research-gate.test.ts:148 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:148 |
| lib/aoe4-build-order/research-gate.test.ts:149 | B19 | — | lib/aoe4-build-order/research-gate.test.ts:149 |
| lib/aoe4-build-order/research-gate.test.ts:150 | B31 | — | lib/aoe4-build-order/research-gate.test.ts:150 |
| lib/aoe4-build-order/research-gate.test.ts:151 | B32 | — | lib/aoe4-build-order/research-gate.test.ts:151 |
| lib/aoe4-build-order/wait-detail.test.ts:81 | W1 | key by name | lib/aoe4-build-order/wait-detail.test.ts:83 |
| claim lib/aoe4-build-order/wait-detail.test.ts:81 "keys research waits by the required tech" | W1 | key by name, not baseId | lib/aoe4-build-order/wait-detail.test.ts:83 |
| claim lib/aoe4-build-order/wait-detail.test.ts:81 "only" (two techs differ) | W2 | one key for every tech | lib/aoe4-build-order/wait-detail.test.ts:84 |
| claim lib/aoe4-build-order/wait-detail.test.ts:81 "apart from a building wait on the same baseId" | W3 | building-style key | lib/aoe4-build-order/wait-detail.test.ts:85 |
| lib/aoe4-build-order/wait-detail.test.ts:83 | W1 | key by name | lib/aoe4-build-order/wait-detail.test.ts:83 |
| lib/aoe4-build-order/wait-detail.test.ts:84 | W2 | — | lib/aoe4-build-order/wait-detail.test.ts:84 |
| lib/aoe4-build-order/wait-detail.test.ts:85 | W3 | — | lib/aoe4-build-order/wait-detail.test.ts:85 |
| lib/aoe4-build-order/wait-detail.test.ts:100 | W4 | — | lib/aoe4-build-order/wait-detail.test.ts:102 |
| claim lib/aoe4-build-order/wait-detail.test.ts:100 "names the required tech from the snapshot" | W4 | — | lib/aoe4-build-order/wait-detail.test.ts:102 |
| claim lib/aoe4-build-order/wait-detail.test.ts:100 "falling back to the baseId" | W5 | — | lib/aoe4-build-order/wait-detail.test.ts:103 |
| lib/aoe4-build-order/wait-detail.test.ts:102 | W4 | — | lib/aoe4-build-order/wait-detail.test.ts:102 |
| lib/aoe4-build-order/wait-detail.test.ts:103 | W5 | — | lib/aoe4-build-order/wait-detail.test.ts:103 |

Other results from the same runs:
- W1, W2 and W3 also failed the added `research` row of the pre-existing `waitReasonOf and waitTargetKey` table (wait-detail.test.ts:71).
- After the first run I removed the name claims that no break could fail: "in the Feudal Age" from :46, "when the wing is never researched" from :52, and "Dark Age" from :99. The :76 test was rebuilt so that its spearman-count assertion comes before the bank precondition, and the redundant gold assertion was dropped. The breaks above were run on that final text (tip 5b63a20).

## Codegen, build, lint

- `codegen`: not set.
- `build` (`link-node-modules && npx next build`): passed.
- `lint` (`npx tsc --noEmit && npm run lint:dup`): passed. tsc reports no errors, and jscpd found 0 clones in both its source and test configs.
- Every stage ran. The one acceptance spec I edited ran alone, with no blocker.

## Invariant check

- A1 (game numbers only from versioned data): upheld. Grant counts, gated pairs and unit tiers come from `rules/abbasid.json` and the snapshot. Popcap comes from the unit entry. The code has no number literals.
- A2 (resources never go negative): upheld. The gate pays nothing and reserves nothing. Grants spend no resources. Order payments still go through `canAfford` and `heldNeed` (test :76).
- A3 (same input, same timings): upheld. The new code has no randomness or clock, and rows are read in JSON key order. The repeat-equality test is :151.

## Unverified assumptions added to the ticket

None. The code relies on no external behavior that a test fakes.

## Defects fixed in code this ticket adds or changes

None found.

## Out-of-scope findings

None in code this diff leaves untouched. A note for acceptance-test: `acceptance/aoe4-simulate-api-waits.spec.ts:255` `secondsByReason` maps detail kinds to reasons by hand and would put a `research` entry under `research` instead of `prerequisite`. That spec runs only English builds today, so it is not wrong now. A future Abbasid gate spec should not reuse it unchanged.

## Verdict
verdict: needs_review
tip: 5b63a20abfb751b542d5cfe838517490ced04cb7
