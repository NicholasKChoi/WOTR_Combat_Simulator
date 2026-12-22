# SGS-268 implementer report 10 (Rework 2, rebase)

- Ticket: SGS-268, Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units
- Branch: `sgs-268-wing-gating-grants`
- Tip: `f5e406d52a880352ead35c96b3baf221cc2380fe` (merge commit `f5e406d`, parents `c3c0368` = `origin/sgs-268-wing-gating-grants` and `32c978a` = `origin/main`)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-268-wing-gating-grants`

## What this pass did

Rework 2 (rebase) had one item: merge `origin/main` into the branch as a merge commit. I merged with `git merge --no-ff origin/main`. I did not rebase or force-push. The merge commit sits on top of `origin/sgs-268-wing-gating-grants` (c3c0368), so tech-lead can do a plain push. The ticket's checkbox is ticked.

Checkout: before the call, the tip was c3c0368 and the own-commit list was empty (no commits beyond `origin/<branch>`). `checkout.sh task` printed `reused ... c3c0368`. The tip did not move, so no own-commit check was needed.

Conflicts, all resolved so both sides' intent survives:

- `data/aoe4-build-order/rules/abbasid.json`: kept both. Order is `techEffectOverrides`, then `techRequires`, then `researchGrants`.
- `lib/aoe4-build-order/data-schema.ts`: `civRulesFileSchema` keeps `techEffectOverrides`, `techRequires` and `researchGrants`.
- `lib/aoe4-build-order/data.ts`: the two new fields stay in `CivData`, after `techEffectOverrides`. The `TechEffectOverride` interface stays separate. The `buildGameData` doc comment now lists all three kinds of load rejection.
- `lib/aoe4-build-order/abbasid-data.test.ts`: the hand-value count goes to `27`: 9 at the base, plus 2 `techEffectOverrides` rows from main, plus 16 rows from this ticket (12 `techRequires`, 4 `researchGrants`). Both describe blocks are kept.
- `docs/aoe4-build-order.md`: the loader bullet uses main's text, then adds this ticket's `techRequires`/`researchGrants` sentences. The field list is "`entryAgeOverrides`, `techEffectOverrides`, `techRequires` and `researchGrants`". The unverified list keeps "the Abbasid `military-wing-4` grant".
- `data/aoe4-build-order/README.md`: the file-table row lists all four overlay fields. Main's `techEffectOverrides` paragraph comes first, then this ticket's `techRequires`/`researchGrants` paragraph.

What the base change broke, and the fixes:

- `lib/aoe4-build-order/simulate-cost-effects.test.ts`: two tests on main research `preservation-of-knowledge` and `fertile-crescent` on Abbasid data with no wing. Those techs are now gated, so the tests stalled:
  - "a research step after Preservation of Knowledge pays 80% of the later tech"
  - "starts the step at the completion instant when the bank covers the new price but not the old one"
  
  Fix: the shared `quiet` helper now drops `techRequires` (`delete parts.civData.techRequires`). No assertion changed. Researching the wing instead would advance the age and move the bank, and that would change the assertions.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts`, "after Preservation of Knowledge technologies, a wing included, cost 80% ...": Preservation of Knowledge now waits forever on the Culture Wing, so every value came back `NaN`.
  - Fix: both runs research `culture-wing` first. That makes the Castle Age, so the later Military Wing is `military-wing-3`.
  - Indexes moved by one.
  - The expected wing price went from 1800/1440 to 3600/2880: `military-wing-3` costs 2400 food + 1200 gold, and 80% of that is 2880.
  - Villager, house and tech values are unchanged.
  - Rule used: this is a test whose scenario the gate changes, so it gets the new expected value. The other five tests in the spec pass unchanged.

## Files touched in this pass

- `data/aoe4-build-order/rules/abbasid.json`: conflict resolved, all three overlay fields kept.
- `data/aoe4-build-order/README.md`: conflict resolved (file-table row and both paragraphs).
- `docs/aoe4-build-order.md`: conflict resolved (loader bullet and unverified list).
- `lib/aoe4-build-order/data-schema.ts`: conflict resolved (three optional fields).
- `lib/aoe4-build-order/data.ts`: conflict resolved (`CivData` fields, `buildGameData` doc comment).
- `lib/aoe4-build-order/abbasid-data.test.ts`: conflict resolved (count 27, both describe blocks).
- `lib/aoe4-build-order/simulate-cost-effects.test.ts`: `quiet` drops `techRequires`.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts`: the Preservation of Knowledge case researches the Culture Wing first.

The rest of the merge diff is main's own change (SGS-267), merged as it stands.

## Tests run

- `npm test` (full suite), at the merge state: 138 files passed and 1 skipped; 4550 tests passed and 2 skipped. The 2 skips are the accepted `blob-build-store.live.test.ts` ones (REPO.md Tooling gaps).
  - Before the fix, `lib/aoe4-build-order` had 2 failures, both in `simulate-cost-effects.test.ts`. After the fix that file passes 14/14.
- Acceptance spec I edited: `acceptance/aoe4-abbasid-cost-effects.spec.ts`.
  - Command: `run.sh <task checkout> "bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 500 npx playwright test acceptance/aoe4-abbasid-cost-effects.spec.ts --reporter=line"`.
  - Before the fix: 1 failed (the Preservation of Knowledge case, `NaN` values), 5 passed. After: 6 passed.
- This ticket's own specs, run alone the same way: `acceptance/aoe4-abbasid-wing-gating.spec.ts acceptance/aoe4-simulate-api-contract.spec.ts`. 82 passed.
- Invariants the tests encode:
  - The gate is a wait that reserves nothing, checked after the age and before the building (A2).
  - Grants spawn at the completion instant, past supply.
  - English and ungated paths are unchanged.
  - Same input, same result (A3).
  - Cost effects still charge their modified prices (A2).

## Pre-existing tests edited

- `lib/aoe4-build-order/simulate-cost-effects.test.ts:quiet` (helper; affects "a research step after Preservation of Knowledge pays 80% of the later tech" and "starts the step at the completion instant when the bank covers the new price but not the old one"):
  - Change: setup only, the helper deletes `techRequires` from the edited `GameData`. No assertion changed.
  - Rule: "any other test keeps its assertion". These tests are about cost effects, not the gate.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts:"after Preservation of Knowledge technologies, a wing included, cost 80% and a villager and a house cost what they did"`:
  - Change: adds `research('culture-wing')` before both runs and shifts the step indexes by one.
  - Expected wing price: 1800 becomes 3600, and 1440 becomes 2880.
  - Rule: "a test of the changed behavior gets the new expected value". The gate decides whether Preservation of Knowledge can start in this scenario.

## Doc claims

- `docs/aoe4-build-order.md` loader bullet: "`supply`, `effects`, `upgradeTargets` and the optional `entryAgeOverrides`, `techEffectOverrides`, `techRequires` and `researchGrants`."
  - Source: `lib/aoe4-build-order/data-schema.ts:civRulesFileSchema` (all four are `.optional()`).
- `docs/aoe4-build-order.md` loader bullet, kept from c3c0368: "`techRequires` maps a tech `baseId` ... English has neither field."
  - Source: `lib/aoe4-build-order/data.ts:checkTechRequires`, `checkResearchGrants`; `data/aoe4-build-order/rules/english.json` has neither key.
- `docs/aoe4-build-order.md` unverified list: "... the English upgrade targets, the Abbasid `military-wing-4` grant, and the English starting age ..."
  - Source: `rules/abbasid.json` `researchGrants.military-wing-4.unverified: true`.
- `data/aoe4-build-order/README.md` file-table row: "an empty `effects` list, no upgrade targets, `entryAgeOverrides`, `techEffectOverrides` (Fertile Crescent and Agriculture), `techRequires` and `researchGrants`."
  - Source: `rules/abbasid.json` keys: `effects: []`, `upgradeTargets: {}`, and the four override fields.
- `lib/aoe4-build-order/data.ts:buildGameData` doc: "rejecting duplicate ids, unknown starting units, age fixes for unknown entries, effect fixes for unknown or non-technology entries, `techRequires` rows naming an unknown tech and `researchGrants` rows naming an unknown entry or unit".
  - Source: the duplicate-id throw, `checkStartingUnits`, `withEntryAges`, `withTechEffects`, `checkTechRequires`, `checkResearchGrants`.
- `lib/aoe4-build-order/simulate-cost-effects.test.ts` comment: "The wing gates are dropped so an Abbasid cost tech starts without its House of Wisdom wing, whose research would advance the age and move the bank."
  - Source: `research.ts:researchItem` `complete` calls `advanceAge` for an age-up tech, and `payCost` spends the wing's cost.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts` comment: "Preservation of Knowledge waits on the Culture Wing, which both runs research first; it makes the Castle Age."
  - Source: `rules/abbasid.json` `techRequires.preservation-of-knowledge = culture-wing`; the opening's Economic Wing makes Feudal, so the Culture Wing makes Castle.

## Pinned outputs

- `acceptance/aoe4-abbasid-cost-effects.spec.ts` Preservation of Knowledge case: wing 3600 without and 2880 with.
  - Source: `military-wing-3` costs 2400 food + 1200 gold in the snapshot, and Preservation of Knowledge applies x0.8.
  - Inputs: the spec's OPENING, then `culture-wing`, (`preservation-of-knowledge`), villager at 400, house at 450, `fertile-crescent` at 500, `military-wing`, over 1500 s.

## Mutation checks

Built from: `at f5e406d52a880352ead35c96b3baf221cc2380fe 01e24a5b1764452c`

- Where they ran: the `mutate-SGS-268` scratch, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-268 sgs-268-wing-gating-grants sgs-268-wing-gating-grants` at f5e406d. The task checkout had no uncommitted changes, so nothing was copied in. The scratch was then removed.
- Provisioning in the scratch: `bash .../bin/link-node-modules.sh .` (the lockfile-keyed install) and `npm run acceptance:setup` before each Playwright run. `commands.codegen` is empty.
- `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before the scratch was created and after it was removed. The two match.
- How each break ran: every break was re-run at this tip.
  - A script applied each break as a literal replacement, ran the test, read the failing tests and their `file:line`, then reset with `git checkout -- <file>` and checked `git diff --exit-code`.
  - Unit tests ran with `npx vitest run <file> --reporter=json`. B32 ran with `-t lets`.
  - Acceptance specs ran as one `run.sh` command per break: `link-node-modules.sh . && npm run acceptance:setup && timeout 300 npx playwright test <spec> --reporter=line`.

Breaks used:

| id | break (file:line, change) |
|---|---|
| B1 | research.ts:84 `waitingOn: 'prerequisite'` → `'resources'` |
| B2 | research.ts:84 `techWait(state, required)` → `techWait(state, step.tech)` |
| B3 | simulate.ts:992 `if (detail === null)` → `if (detail === null \|\| detail.kind === 'research')` |
| B4 | simulate.ts:1014 breakdown adds 0 seconds while `waitingFor.kind === 'research'` |
| B5 | research.ts:83 `if (required !== undefined)` → `if (false && ...)` (gate skipped) |
| B6 | research.ts:84 `payCost(state, modifiedCostOf(entry, 1, undefined, state), 'research')` before the gate's return (pays while gated) |
| B7 | research.ts:82-85 gate block moved after the building check (alternative: gate after the building) |
| B8 | research.ts:82-85 gate block moved before `researchEntry` (alternative: gate before the age) |
| B9 | research.ts:43 `markCompleted(state, index)` removed |
| B10 | simulate.ts:28 `SAMPLE_SECONDS = 5` → `2` |
| B11 | research.ts:52 requirement met only once its research marker is before `state.time` (alternative: release at the next wake) |
| B12 | research.ts:84 gate returns `reserve: modifiedCostOf(entry, 1, undefined, state)` (alternative: the gate reserves the tech's cost) |
| B13 | data/aoe4-build-order/aoe4world/abbasid.json:3380 `spearman-1` food 60 → 40 |
| B14 | research.ts:52 `return required;` (ignores `state.researched`) |
| B15 | research.ts:51 `: undefined` → `: tech` (a tech with no row is gated on itself) |
| B16 | research.ts:91 cost times 2 when `techRequires` has an own row for `step.tech` (met-row path differs) |
| B17 | research.ts:91 cost times 2 when `techRequires` exists and has no row for `step.tech` (no-row path differs) |
| B18 | research.ts:42 `grantUnits` removed from completion and called after `target.paid.push(...)` at :101 (alternative: grant at payment) |
| B19 | research.ts:24 `i < count` → `i < count - 1` |
| B20 | research.ts:23 `resolveUnitEntry(baseId, state)!` → `state.data.byBaseId.get(baseId)!.at(-1)!` (alternative: highest-tier entry) |
| B21 | data/aoe4-build-order/rules/abbasid.json:34 `"scout": 1` → `2` |
| B22 | research.ts:26 `state.spawn(unit, at)` → `recordUnits(state, unit, 1)` |
| B23 | research.ts:100 handler returns a `population` wait when a grant row exists and population + 4 > supply |
| B24 | research.ts:25 `if (population + popcap > supply) return;` before the add |
| B25 | research.ts:25 `state.population += unit.costs.popcap` removed |
| B26 | research.ts:19,22 row looked up as `${entry.baseId}-1` (alternative: one row per tech, not per entry) |
| B27 | research.ts:40 `advanceAge(...)` removed |
| B28 | research.ts:42 `grantUnits` scheduled at `state.time + 1` (alternative: grants after the completion instant) |
| B29 | research.ts:19,22 row looked up as `military-wing-${entry.age}` (rows applied to every tech) |
| B31 | research.ts:114 `record.entry.age < target.age` → `< target.age - 1` |
| B32 | research.ts:16-24 a module counter adds one unit per row from the second `grantUnits` call on |
| B33 | research.ts:42 `grantUnits(state, entry, at);` removed |
| D1 | rules/abbasid.json:120-124 the `improved-processing` row removed |
| D3 | rules/abbasid.json:126 `boot-camp` value `military-wing` → `culture-wing` |
| D4 | rules/abbasid.json:189 `military-wing-3` handcannoneer 3 → 2 (run against abbasid-data.test.ts) |
| D4r | the D4 change, run against research-gate.test.ts |
| D4b | rules/abbasid.json:196 `military-wing-4` handcannoneer 3 → 2 |
| D5 | rules/abbasid.json:171 an `economic-wing-1` grant row added |
| D6 | rules/abbasid.json:199 `military-wing-4` `unverified: true` → `false` |
| D7 | rules/english.json:188 `"techRequires": {}` added |
| D8 | data.ts:248 `deepFreeze(civData)` → `deepFreeze({ techRequires: {}, ...civData })` |
| D9 | data.ts:162 `[tech, required.value]` → `[required.value]` (key side unchecked) |
| D10 | data.ts:162 `[tech, required.value]` → `[tech]` (value side unchecked) |
| D11 | data.ts:172 `if (!byId.has(id))` → `if (false && ...)` |
| D12 | data.ts:176 `?.[0].type !== 'unit'` → `=== undefined` (any baseId accepted as a unit) |
| D13 | data-schema.ts:115 `.int().min(1)` → `.int().min(0)` |
| D14 | data-schema.ts:115 `.int().min(1)` → `.min(1)` |
| D15 | data-schema.ts:115 grant hand value without `source` |
| D16 | data-schema.ts:114 requirement hand value without `unverified` |
| W1 | wait-detail.ts:119 key `research:${detail.tech.name}` (alternative: key by name, not baseId) |
| W2 | wait-detail.ts:119 key `'research'` |
| W3 | wait-detail.ts:119 key `building:${detail.tech.baseId}#` |
| W4 | wait-detail.ts:71 `tech: { baseId, name: baseId }` |
| W5 | wait-detail.ts:71 name fallback `''` instead of the baseId |
| A39 | research.ts:84 the gate's detail throws (route answers 500) |
| A50 | research.ts:43 `markCompleted(state, index)` removed (B9, run against the wing-gating spec) |
| A51 | engine-common.ts:108 `completedAt = state.time` → `= 0` |
| A52 | the B1 change, run against the wing-gating spec |
| A52b | research.ts:52 requirement treated as met once `state.time > 1000` (alternative: the wait ends before the horizon) |
| A52c | the B2 change, run against the wing-gating spec |
| A54 | the B3 change, run against the wing-gating spec |
| A55 | the B4 change, run against the wing-gating spec |
| A63 | the B14 change, run against the wing-gating spec |
| A64 | the B11 change, run against the wing-gating spec |
| C1 | docs/api/openapi.json:8904 `"const": "research"` → `"required-tech"` |
| P114 | research.ts:40 `advanceAge(...)` removed (B27, run against the cost-effects spec) |
| P115 | data/aoe4-build-order/aoe4world/abbasid.json:11121,11134,11147 Preservation of Knowledge multipliers 0.8 → 0.9 |

Results, one row per item and per claim:

| item | break | alternative substituted | failing assertion |
|---|---|---|---|
| acceptance/aoe4-abbasid-cost-effects.spec.ts:114 | P114 | — | acceptance/aoe4-abbasid-cost-effects.spec.ts:114 |
| acceptance/aoe4-abbasid-cost-effects.spec.ts:115 | P115 (only :115 fails in that test) | — | acceptance/aoe4-abbasid-cost-effects.spec.ts:115 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:39 | A39 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:39 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:46 | A52 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:52 |
| claim acceptance/aoe4-abbasid-wing-gating.spec.ts:46 "boot-camp in the Feudal Age" (the Economic Wing completes first) | A50 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:50 |
| claim acceptance/aoe4-abbasid-wing-gating.spec.ts:46 "without the Military Wing waits on a research detail" | A52 | waits on resources | acceptance/aoe4-abbasid-wing-gating.spec.ts:52 |
| claim acceptance/aoe4-abbasid-wing-gating.spec.ts:46 "naming the wing" | A52c | names the step's own tech | acceptance/aoe4-abbasid-wing-gating.spec.ts:52 |
| claim acceptance/aoe4-abbasid-wing-gating.spec.ts:46 "for the whole horizon" | A52b | the wait ends at 1000 s | acceptance/aoe4-abbasid-wing-gating.spec.ts:52 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:50 | A50 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:50 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:51 | A51 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:51 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:52 | A52 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:52 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:54 | A54 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:54 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:55 | A55 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:55 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:58 | A64 | release at the next wake | acceptance/aoe4-abbasid-wing-gating.spec.ts:64 |
| claim acceptance/aoe4-abbasid-wing-gating.spec.ts:58 "boot-camp behind a Military Wing in research" | A50 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:62 |
| claim acceptance/aoe4-abbasid-wing-gating.spec.ts:58 "waits on the wing only until it completes" | A64 | release at the next wake, not the completion | acceptance/aoe4-abbasid-wing-gating.spec.ts:64 |
| claim acceptance/aoe4-abbasid-wing-gating.spec.ts:58 "then starts" | A63 | a met requirement still gates | acceptance/aoe4-abbasid-wing-gating.spec.ts:63 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:62 | A50 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:62 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:63 | A63 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:63 |
| acceptance/aoe4-abbasid-wing-gating.spec.ts:64 | A64 | — | acceptance/aoe4-abbasid-wing-gating.spec.ts:64 |
| acceptance/aoe4-simulate-api-contract.spec.ts:121 | C1 | — | acceptance/aoe4-simulate-api-contract.spec.ts:121 |
| lib/aoe4-build-order/abbasid-data.test.ts:72 | D1 | — | lib/aoe4-build-order/abbasid-data.test.ts:72 |
| lib/aoe4-build-order/abbasid-data.test.ts:163 | D3 | — | lib/aoe4-build-order/abbasid-data.test.ts:164 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:163 "each wing technology" (all 12 rows) | D1 | — | lib/aoe4-build-order/abbasid-data.test.ts:164 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:163 "behind its House of Wisdom wing" | D3 | another wing | lib/aoe4-build-order/abbasid-data.test.ts:164 |
| lib/aoe4-build-order/abbasid-data.test.ts:164 | D3 | — | lib/aoe4-build-order/abbasid-data.test.ts:164 |
| lib/aoe4-build-order/abbasid-data.test.ts:180 | D4 | — | lib/aoe4-build-order/abbasid-data.test.ts:181 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:180 "grants units for each Military Wing tier" | D4 | — | lib/aoe4-build-order/abbasid-data.test.ts:181 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:180 "only" (no other entry) | D5 | — | lib/aoe4-build-order/abbasid-data.test.ts:181 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:180 "the tier 4 grant unverified" | D6 | — | lib/aoe4-build-order/abbasid-data.test.ts:187 |
| lib/aoe4-build-order/abbasid-data.test.ts:181 | D4 | — | lib/aoe4-build-order/abbasid-data.test.ts:181 |
| lib/aoe4-build-order/abbasid-data.test.ts:187 | D6 | — | lib/aoe4-build-order/abbasid-data.test.ts:187 |
| lib/aoe4-build-order/abbasid-data.test.ts:195 | D7 | — | lib/aoe4-build-order/abbasid-data.test.ts:196 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:195 "absent from the English rules file" | D7 | — | lib/aoe4-build-order/abbasid-data.test.ts:196 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:195 "and its GameData" | D8 | — | lib/aoe4-build-order/abbasid-data.test.ts:197 |
| lib/aoe4-build-order/abbasid-data.test.ts:196 | D7 | — | lib/aoe4-build-order/abbasid-data.test.ts:196 |
| lib/aoe4-build-order/abbasid-data.test.ts:197 | D8 | — | lib/aoe4-build-order/abbasid-data.test.ts:197 |
| lib/aoe4-build-order/abbasid-data.test.ts:208 | D9 (only the techRequires-key row fails; D10, D11, D12 each fail only their own row) | key side unchecked | lib/aoe4-build-order/abbasid-data.test.ts:208 |
| lib/aoe4-build-order/abbasid-data.test.ts:211 | D13 | — | lib/aoe4-build-order/abbasid-data.test.ts:217 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:211 "is rejected by the rules schema" | D16 | — | lib/aoe4-build-order/abbasid-data.test.ts:217 |
| lib/aoe4-build-order/abbasid-data.test.ts:212 | D13 (only this row fails) | — | lib/aoe4-build-order/abbasid-data.test.ts:217 |
| lib/aoe4-build-order/abbasid-data.test.ts:213 | D14 (only this row fails) | — | lib/aoe4-build-order/abbasid-data.test.ts:217 |
| lib/aoe4-build-order/abbasid-data.test.ts:214 | D15 (only this row fails) | — | lib/aoe4-build-order/abbasid-data.test.ts:217 |
| lib/aoe4-build-order/abbasid-data.test.ts:215 | D16 (only this row fails) | — | lib/aoe4-build-order/abbasid-data.test.ts:217 |
| lib/aoe4-build-order/abbasid-data.test.ts:217 | D13 | — | lib/aoe4-build-order/abbasid-data.test.ts:217 |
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
| claim lib/aoe4-build-order/research-gate.test.ts:52 "with only the step-stuck warning" | B1 | — | lib/aoe4-build-order/research-gate.test.ts:53 |
| lib/aoe4-build-order/research-gate.test.ts:53 | B5 | — | lib/aoe4-build-order/research-gate.test.ts:53 |
| lib/aoe4-build-order/research-gate.test.ts:54 | B6 | — | lib/aoe4-build-order/research-gate.test.ts:54 |
| lib/aoe4-build-order/research-gate.test.ts:57 | B7 | gate after the building check | lib/aoe4-build-order/research-gate.test.ts:59 |
| claim lib/aoe4-build-order/research-gate.test.ts:57 "waits on the wing, not the building" | B7 | gate after the building check | lib/aoe4-build-order/research-gate.test.ts:59 |
| claim lib/aoe4-build-order/research-gate.test.ts:57 "when no House of Wisdom is built" | B7 | gate after the building check | lib/aoe4-build-order/research-gate.test.ts:59 |
| lib/aoe4-build-order/research-gate.test.ts:59 | B7 | gate after the building check | lib/aoe4-build-order/research-gate.test.ts:59 |
| lib/aoe4-build-order/research-gate.test.ts:62 | B8 | gate before the age check | lib/aoe4-build-order/research-gate.test.ts:65 |
| claim lib/aoe4-build-order/research-gate.test.ts:62 "waits on the age, not the wing, while the age is not reached" | B8 | gate before the age check | lib/aoe4-build-order/research-gate.test.ts:65 |
| claim lib/aoe4-build-order/research-gate.test.ts:62 "even with the wing in research" | B9 | — | lib/aoe4-build-order/research-gate.test.ts:64 |
| lib/aoe4-build-order/research-gate.test.ts:64 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:64 |
| lib/aoe4-build-order/research-gate.test.ts:65 | B8 | gate before the age check | lib/aoe4-build-order/research-gate.test.ts:65 |
| lib/aoe4-build-order/research-gate.test.ts:68 | B11 | release at the next wake | lib/aoe4-build-order/research-gate.test.ts:72 |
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
| lib/aoe4-build-order/research-gate.test.ts:93 | B14 (fails the met-wing row); B15 (fails both rows) | a met requirement still gates | lib/aoe4-build-order/research-gate.test.ts:93 |
| lib/aoe4-build-order/research-gate.test.ts:94 | B16 (fails the met-wing row only); B17 (fails both rows) | — | lib/aoe4-build-order/research-gate.test.ts:94 |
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
| lib/aoe4-build-order/research-gate.test.ts:125 | B26 (all three rows); D4r and D4b each fail only their own row | one row per tech (tier 1 row for every tier) | lib/aoe4-build-order/research-gate.test.ts:125 |
| lib/aoe4-build-order/research-gate.test.ts:128 | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "adds the Feudal Age camel riders" | B26 | the tier 1 row (spearmen and archers) | lib/aoe4-build-order/research-gate.test.ts:135 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "the same completion advances the age to Castle" | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "at the instant" | B28 | grants after the completion instant | lib/aoe4-build-order/research-gate.test.ts:135 |
| lib/aoe4-build-order/research-gate.test.ts:130 | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| lib/aoe4-build-order/research-gate.test.ts:134 | B18 | grant at payment (camel riders before 100) | lib/aoe4-build-order/research-gate.test.ts:134 |
| lib/aoe4-build-order/research-gate.test.ts:135 | B33 | — | lib/aoe4-build-order/research-gate.test.ts:135 |
| lib/aoe4-build-order/research-gate.test.ts:138 | B29 | — | lib/aoe4-build-order/research-gate.test.ts:141 |
| claim lib/aoe4-build-order/research-gate.test.ts:138 "adds no unit for %s, which has no row" | B29 | rows applied to every tech | lib/aoe4-build-order/research-gate.test.ts:141 |
| lib/aoe4-build-order/research-gate.test.ts:140 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:140 |
| lib/aoe4-build-order/research-gate.test.ts:141 | B29 | — | lib/aoe4-build-order/research-gate.test.ts:141 |
| lib/aoe4-build-order/research-gate.test.ts:144 | B31 | — | lib/aoe4-build-order/research-gate.test.ts:151 |
| claim lib/aoe4-build-order/research-gate.test.ts:144 "lets a later unit upgrade convert the granted units" | B31 | — | lib/aoe4-build-order/research-gate.test.ts:151 |
| claim lib/aoe4-build-order/research-gate.test.ts:144 "the same on every run" | B32 | — | lib/aoe4-build-order/research-gate.test.ts:152 |
| lib/aoe4-build-order/research-gate.test.ts:149 | B9 | — | lib/aoe4-build-order/research-gate.test.ts:149 |
| lib/aoe4-build-order/research-gate.test.ts:150 | B19 | — | lib/aoe4-build-order/research-gate.test.ts:150 |
| lib/aoe4-build-order/research-gate.test.ts:151 | B31 | — | lib/aoe4-build-order/research-gate.test.ts:151 |
| lib/aoe4-build-order/research-gate.test.ts:152 | B32 | — | lib/aoe4-build-order/research-gate.test.ts:152 |
| lib/aoe4-build-order/wait-detail.test.ts:81 | W1 | key by name | lib/aoe4-build-order/wait-detail.test.ts:83 |
| claim lib/aoe4-build-order/wait-detail.test.ts:81 "keys research waits by the required tech" | W1 | key by name, not baseId | lib/aoe4-build-order/wait-detail.test.ts:83 |
| claim lib/aoe4-build-order/wait-detail.test.ts:81 "only" (two techs differ) | W2 | one key for every tech | lib/aoe4-build-order/wait-detail.test.ts:84 |
| claim lib/aoe4-build-order/wait-detail.test.ts:81 "apart from a building wait on the same baseId" | W3 | building-style key | lib/aoe4-build-order/wait-detail.test.ts:85 |
| lib/aoe4-build-order/wait-detail.test.ts:83 | W1 | key by name | lib/aoe4-build-order/wait-detail.test.ts:83 |
| lib/aoe4-build-order/wait-detail.test.ts:84 | W2 | — | lib/aoe4-build-order/wait-detail.test.ts:84 |
| lib/aoe4-build-order/wait-detail.test.ts:85 | W3 | — | lib/aoe4-build-order/wait-detail.test.ts:85 |
| lib/aoe4-build-order/wait-detail.test.ts:100 | W4 | — | lib/aoe4-build-order/wait-detail.test.ts:102 |
| claim lib/aoe4-build-order/wait-detail.test.ts:100 "techWait names the required tech from the snapshot" | W4 | name set to the baseId | lib/aoe4-build-order/wait-detail.test.ts:102 |
| claim lib/aoe4-build-order/wait-detail.test.ts:100 "falling back to the baseId" | W5 | fallback to an empty name | lib/aoe4-build-order/wait-detail.test.ts:103 |
| lib/aoe4-build-order/wait-detail.test.ts:102 | W4 | — | lib/aoe4-build-order/wait-detail.test.ts:102 |
| lib/aoe4-build-order/wait-detail.test.ts:103 | W5 | — | lib/aoe4-build-order/wait-detail.test.ts:103 |

## Codegen, build, lint

- codegen: not set.
- build: `link-node-modules.sh . && npx next build` passed.
- lint: `npx tsc --noEmit && npm run lint:dup` passed, with 0 type errors and 0 clones.
- No stage was skipped. Every acceptance spec I edited or reran was run alone and passed.
- `git diff --stat origin/main` lists only this ticket's files plus the two test files fixed for the gate. No tool-made changes (lockfile, reformatting, cache files).

## Invariant check

- A1 (game numbers only from versioned data): upheld. The gate rows and grant rows live in `rules/abbasid.json` with sources. Costs come from the snapshot through `modifiedCostOf`.
- A2 (resources never go negative): upheld. The gate returns before any payment. Grants spend nothing. The gated research path pays `modifiedCostOf` after `canAffordHeld`, as main's research path does.
- A3 (same input, same timings): upheld. `research-gate.test.ts:152` checks a repeat run is equal, and no randomness was added.
- English unchanged: `rules/english.json` has neither new field, and the full suite's English tests keep their assertions.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None. The two test fixes above come from main's new tests meeting this ticket's gate. No code defect was involved.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: f5e406d52a880352ead35c96b3baf221cc2380fe
