# SGS-268 implementer report 7

- Ticket: SGS-268 (Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units), risk high
- Pass: Rework 1 (review), from `reports/SGS-268-review-6.md`. Both Required-fixes items are done and ticked in the ticket.
- Branch: `sgs-268-wing-gating-grants`. It has two commits on `origin/main` (51814b3): 5b63a20 (the reviewed work) and a782400 (this pass).
- Tip: `a7824008a0b39829f75a73914a5144682b804e85`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-268-wing-gating-grants`
- `checkout.sh task` reused the checkout at 5b63a20. The checkout has no `origin/sgs-268-wing-gating-grants` ref, so the own-commit check was skipped (common.md Skips).

## Files touched (this pass)

- `lib/aoe4-build-order/research-gate.test.ts`: the "adds the Feudal Age camel riders at the instant ..." test now reads the camel riders with `tierCountAt` from `./test-helpers`. It asserts `tierCountAt(result, 'camel-rider-3', 95)` is 0 (the precondition), then `tierCountAt(result, 'camel-rider-3', 100)` is 2. Before, it used an inline `unitsProduced.find(...)` copy of that helper.
- `tickets/SGS-268-wing-gating-grants.md` (state): ticked both Rework 1 boxes.

Every other file on the branch is unchanged since 5b63a20. The file list and doc claims in `SGS-268-implementer-5.md` still hold.

## Tests run

- The three changed unit test files (`research-gate.test.ts`, `wait-detail.test.ts`, `abbasid-data.test.ts`): 110 passed, 0 failed.
- `npm test` (full suite): 137 files passed and 1 skipped; 4494 tests, of which 4492 passed and 2 were skipped. The 2 skips are the `blob-build-store.live.test.ts` tests that REPO.md Tooling gaps names.
- Invariants these tests encode: unchanged from report 5. The changed test checks that the Feudal `military-wing-2` grant lands exactly at the completion instant: 0 camel riders at 95, then 2 at 100.
- No acceptance spec was added or edited in this pass.

## Pre-existing tests edited

None in this pass. Report 5 lists the earlier ones (the contract spec kind list and tuple, the two `wait-detail.test.ts` table rows, and the `abbasid-data.test.ts` count 9 → 25). This pass changed none of them.

## Doc claims

None added or changed in this pass. The diff touches only a test.

## Pinned outputs

None.

## Mutation checks

Built from: `at a7824008a0b39829f75a73914a5144682b804e85 57af0c62647fb0c6`

- Where they ran: the `mutate-SGS-268` scratch, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-268 sgs-268-wing-gating-grants sgs-268-wing-gating-grants` at a782400. The task checkout had no uncommitted changes, so nothing was copied in.
- Provisioning in the scratch: `bash .../bin/link-node-modules.sh .` (the lockfile-keyed install). `commands.codegen` is empty.
- How each break ran: a script applied the break as a literal replacement, ran `npx vitest run <test file> --reporter=json`, read the failing tests and their `file:line`, then reset the file with `git checkout -- <file>` and checked `git diff --exit-code`. B32 ran with `-t lets`.
- `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before the scratch was created and again after it was removed. The two match.
- Breaks re-run at this tip:
  - The ones covering the moved or new items in `research-gate.test.ts` (:134 and below shifted by one line): B9, B14-B20, B26-B29, B31-B33, D4, D4b.
  - The ones for the item rows and claim rows added in this pass: D9-D12, WT, W1, WR.
- Breaks not re-run: rows whose item line and text did not change since 5b63a20 (C1, B1-B8, B10-B13, B21-B25, D1, D3, D5-D8, D13-D16, W2-W5). They keep the result recorded in report 5. The breaked production and data files are byte-identical between 5b63a20 and a782400.

Breaks used (production lines are the same at both tips):

| id | break (file:line, change) |
|---|---|
| B1 | research.ts:84 `waitingOn: 'prerequisite'` → `'resources'` |
| B2 | research.ts:84 `techWait(state, required)` → `techWait(state, step.tech)` |
| B3 | simulate.ts:992 `if (detail === null)` → `if (detail === null \|\| detail.kind === 'research')` |
| B4 | simulate.ts:1014 breakdown adds 0 seconds while `waitingFor.kind === 'research'` |
| B5 | research.ts:83 `if (required !== undefined)` → `if (false && ...)` (gate skipped) |
| B6 | research.ts:83-84 `payCost(state, costOf(entry, 1), 'research')` inserted before the gate's return (pays while gated) |
| B7 | research.ts:82-85 gate block moved after the building check (alternative: gate after the building) |
| B8 | research.ts:82-85 gate block moved before `researchEntry` (alternative: gate before the age) |
| B9 | research.ts:43 `markCompleted(state, index)` removed |
| B10 | simulate.ts:28 `SAMPLE_SECONDS = 5` → `2` |
| B11 | research.ts:52 requirement met only once its marker is before `state.time` (alternative: release at the next wake) |
| B12 | research.ts:84 gate returns `reserve: costOf(entry, 1)` (alternative: the gate reserves the tech's cost) |
| B13 | data/aoe4-build-order/aoe4world/abbasid.json:3380 `spearman-1` food 60 → 40 |
| B14 | research.ts:52 `return required;` (ignores `state.researched`) |
| B15 | research.ts:51 `: undefined` → `: tech` (a tech with no row is gated on itself) |
| B16 | research.ts:91 `costOf(entry, techRequires has own row for step.tech ? 2 : 1)` (met-row path differs) |
| B17 | research.ts:91 `costOf(entry, techRequires present and no own row ? 2 : 1)` (no-row path differs when the field exists) |
| B18 | research.ts:42 `grantUnits` removed from completion and called after `target.paid.push(...)` at :101 (alternative: grant at payment) |
| B19 | research.ts:24 `i < count` → `i < count - 1` |
| B20 | research.ts:23 `resolveUnitEntry(baseId, state)!` → `state.data.byBaseId.get(baseId)!.at(-1)!` (alternative: highest-tier entry) |
| B21 | data/aoe4-build-order/rules/abbasid.json:34 `"scout": 1` → `2` |
| B22 | research.ts:26 `state.spawn(unit, at)` → `recordUnits(state, unit, 1)` |
| B23 | research.ts:100 handler returns a `population` wait when a grant row exists and population + 4 > supply |
| B24 | research.ts:25 `if (population + popcap > supply) return;` before the add |
| B25 | research.ts:25 `state.population += unit.costs.popcap` removed |
| B26 | research.ts:17,19,22 row looked up as `${entry.baseId}-1` (alternative: one row per tech, not per entry) |
| B27 | research.ts:40 `advanceAge(...)` removed |
| B28 | research.ts:42 `grantUnits` scheduled at `state.time + 1` (alternative: grants after the completion instant) |
| B29 | research.ts:17,19,22 row looked up as `military-wing-${entry.age}` (rows applied to every tech) |
| B31 | research.ts:114 `record.entry.age < target.age` → `< target.age - 1` |
| B32 | research.ts:16-24 a module counter adds one unit per row on the second `grantUnits` call |
| B33 | research.ts:42 `grantUnits(state, entry, at);` removed |
| D1 | rules/abbasid.json:84-88 the `improved-processing` row removed |
| D3 | rules/abbasid.json:90 `boot-camp` value `military-wing` → `culture-wing` |
| D4 | rules/abbasid.json:153 `military-wing-3` handcannoneer 3 → 2 |
| D4b | rules/abbasid.json:160 `military-wing-4` handcannoneer 3 → 2 |
| D5 | rules/abbasid.json:135 an `economic-wing-1` grant row added |
| D6 | rules/abbasid.json:163 `military-wing-4` `unverified: true` → `false` |
| D7 | rules/english.json:188 `"techRequires": {}` added |
| D8 | data.ts:224 `deepFreeze(civData)` → `deepFreeze({ techRequires: {}, ...civData })` |
| D9 | data.ts:153 `[tech, required.value]` → `[required.value]` (key side unchecked) |
| D10 | data.ts:153 `[tech, required.value]` → `[tech]` (value side unchecked) |
| D11 | data.ts:163 `if (!byId.has(id))` → `if (false && ...)` |
| D12 | data.ts:167 `?.[0].type !== 'unit'` → `=== undefined` (any baseId accepted as a unit) |
| D13 | data-schema.ts:112 `.int().min(1)` → `.int().min(0)` |
| D14 | data-schema.ts:112 `.int().min(1)` → `.min(1)` |
| D15 | data-schema.ts:112 hand value without `source` |
| D16 | data-schema.ts:111 hand value without `unverified` |
| W1 | wait-detail.ts:119 key `research:${detail.tech.name}` (alternative: key by name, not baseId) |
| W2 | wait-detail.ts:119 key `'research'` |
| W3 | wait-detail.ts:119 key `building:${detail.tech.baseId}#` |
| W4 | wait-detail.ts:71 `tech: { baseId, name: baseId }` |
| W5 | wait-detail.ts:71 name fallback `''` instead of the baseId |
| WT | wait-detail.ts:159 `return detail.tech.name;` → `` return `the ${detail.tech.name}`; `` (alternative: an article before the tech name) |
| WR | wait-detail.ts:102 `case 'research':` removed from the `prerequisite` group (research falls to `detail.kind`) |
| C1 | docs/api/openapi.json:8904 `"const": "research"` → `"required-tech"` |

Results, one row per item and per claim:

| item | break | alternative substituted | failing assertion |
|---|---|---|---|
| acceptance/aoe4-simulate-api-contract.spec.ts:121 | C1 | — | acceptance/aoe4-simulate-api-contract.spec.ts:121 |
| lib/aoe4-build-order/abbasid-data.test.ts:69 | D1 | — | lib/aoe4-build-order/abbasid-data.test.ts:69 |
| lib/aoe4-build-order/abbasid-data.test.ts:160 | D3 | — | lib/aoe4-build-order/abbasid-data.test.ts:161 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:160 "each wing technology" (all 12 rows) | D1 | — | lib/aoe4-build-order/abbasid-data.test.ts:161 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:160 "behind its House of Wisdom wing" | D3 | another wing | lib/aoe4-build-order/abbasid-data.test.ts:161 |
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
| lib/aoe4-build-order/abbasid-data.test.ts:197 | D11 | — | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| lib/aoe4-build-order/abbasid-data.test.ts:198 | D9 (only this row fails) | key side unchecked | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| lib/aoe4-build-order/abbasid-data.test.ts:199 | D10 (only this row fails) | value side unchecked | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| lib/aoe4-build-order/abbasid-data.test.ts:200 | D11 (only this row fails) | — | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| lib/aoe4-build-order/abbasid-data.test.ts:201 | D12 (only this row fails) | any baseId accepted as a unit | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:202 "throws on load for %s" | D11 | the load accepts an unknown entry | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| lib/aoe4-build-order/abbasid-data.test.ts:205 | D9 | — | lib/aoe4-build-order/abbasid-data.test.ts:205 |
| lib/aoe4-build-order/abbasid-data.test.ts:208 | D13 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:208 "is rejected by the rules schema" | D16 | — | lib/aoe4-build-order/abbasid-data.test.ts:214 |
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
| lib/aoe4-build-order/research-gate.test.ts:88 | B17 | — | lib/aoe4-build-order/research-gate.test.ts:94 |
| lib/aoe4-build-order/research-gate.test.ts:89 | B15 | a tech with no row is gated | lib/aoe4-build-order/research-gate.test.ts:93 |
| lib/aoe4-build-order/research-gate.test.ts:90 | B14 (only this row fails) | a met requirement still gates | lib/aoe4-build-order/research-gate.test.ts:93 |
| claim lib/aoe4-build-order/research-gate.test.ts:91 "as it runs with techRequires removed from the data" | B17 (row :89) and B16 (row :90): the start, completion and wait details match but the cost differs from the run without the field | — | lib/aoe4-build-order/research-gate.test.ts:94 |
| lib/aoe4-build-order/research-gate.test.ts:93 | B14 (row :90); B15 (row :89) | — | lib/aoe4-build-order/research-gate.test.ts:93 |
| lib/aoe4-build-order/research-gate.test.ts:94 | B16 (row :90); B17 (rows :89 and :90) | — | lib/aoe4-build-order/research-gate.test.ts:94 |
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
| lib/aoe4-build-order/research-gate.test.ts:118 | B26 | one row per tech | lib/aoe4-build-order/research-gate.test.ts:125 |
| lib/aoe4-build-order/research-gate.test.ts:119 | B20 (fails this row; rows :120 and :121 pass, as handcannoneer has one entry) | highest-tier entry (`camel-rider-4`) | lib/aoe4-build-order/research-gate.test.ts:125 |
| lib/aoe4-build-order/research-gate.test.ts:120 | D4 (only this row fails) | — | lib/aoe4-build-order/research-gate.test.ts:125 |
| lib/aoe4-build-order/research-gate.test.ts:121 | D4b (only this row fails) | — | lib/aoe4-build-order/research-gate.test.ts:125 |
| claim lib/aoe4-build-order/research-gate.test.ts:122 "at the one entry of the unit for that age" | B20 (row :119 gets `camel-rider-4`) | highest-tier entry | lib/aoe4-build-order/research-gate.test.ts:125 |
| lib/aoe4-build-order/research-gate.test.ts:124 | B18 | grant at payment | lib/aoe4-build-order/research-gate.test.ts:124 |
| lib/aoe4-build-order/research-gate.test.ts:125 | B26 | one row per tech (tier 1 row for every tier) | lib/aoe4-build-order/research-gate.test.ts:125 |
| lib/aoe4-build-order/research-gate.test.ts:128 | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "adds the Feudal Age camel riders" | B26 | the tier 1 row (spearmen and archers) | lib/aoe4-build-order/research-gate.test.ts:135 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "the same completion advances the age to Castle" | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| claim lib/aoe4-build-order/research-gate.test.ts:128 "at the instant" | B28 | grants after the completion instant | lib/aoe4-build-order/research-gate.test.ts:135 |
| lib/aoe4-build-order/research-gate.test.ts:130 | B27 | — | lib/aoe4-build-order/research-gate.test.ts:130 |
| lib/aoe4-build-order/research-gate.test.ts:134 | B18 | grant at payment (camel riders at 0) | lib/aoe4-build-order/research-gate.test.ts:134 |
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
| lib/aoe4-build-order/wait-detail.test.ts:44 | WT (only this row fails) | an article before the tech name | lib/aoe4-build-order/wait-detail.test.ts:53 |
| lib/aoe4-build-order/wait-detail.test.ts:65 | WR (reason; only this row fails); W1 (key, fails this row at :71) | research counted under its own kind | lib/aoe4-build-order/wait-detail.test.ts:70 |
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

Observed at this tip:
- B18 fails :134, because the camel riders already exist at 95. B33 and B28 both fail :135, where the count is 0 at 100.
- WT fails only the row at wait-detail.test.ts:44. WR fails only the row at :65, on its `waitReasonOf` assertion (:70). W1 fails that row on its `waitTargetKey` assertion (:71) and also fails :83.
- D9, D10, D11 and D12 each fail only their own row of the load-error table (:198, :199, :200 and :201).
- D4 and D4b each fail only their own row (:120 and :121). B20 fails row :119 with `camel-rider-4` and leaves :120 and :121 passing.

## Codegen, build, lint

- `codegen`: not set.
- `build`: passed (`link-node-modules && npx next build`).
- `lint` (`npx tsc --noEmit && npm run lint:dup`): passed. tsc reported no errors, and jscpd found 0 clones in both configs.
- Every stage ran. No acceptance spec was edited in this pass.
- `git status` is clean. `git diff --stat origin/main` shows the same 16 files as before this pass.

## Invariant check

- A1 (game numbers only from versioned data): upheld. No production code changed.
- A2 (resources never go negative): upheld. No production code changed.
- A3 (same input, same timings): upheld. The repeat-equality test (:152) still fails under B32.

## Unverified assumptions added to the ticket

None.

## Defects fixed in code this ticket adds or changes

None. The rework touched only a test and the mutation record.

## Out-of-scope findings

None in code the diff leaves untouched. The review's engine note still stands, and it belongs to the code-factory repo: `scripts/mutation-items.sh` does not list `it.each<...>([` tables or rows added inside a pre-existing table. This report adds those rows by hand.

## Verdict
verdict: needs_review
tip: a7824008a0b39829f75a73914a5144682b804e85
