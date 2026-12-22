# SGS-268: Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M19
- **Priority**: high
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none
- **LOC estimate**: 120 (business logic: `research.ts` gate check and grants about 35, `simulate.ts` the engine-provided spawn member about 10, `wait-detail.ts` `techWait` and the three `research` cases about 15, `model.ts` variant about 3, `data.ts` load checks about 30, `data-schema.ts` two schemas about 20, `CivData` fields about 6; tests, docs, OpenAPI and `rules/abbasid.json` data excluded)
- **Depends on**: SGS-266
- **On merge**: none
- **Source**: M19.2 (wing-gated techs, Military Wing free units) and M19.5 (format doc wait kinds, OpenAPI wait detail, unit tests) of `MILESTONES.md`; `design/M19.md` Contracts (Overlay fields `techRequires` and `researchGrants`, Wait detail, Caller table), Behavior rules (gated tech, grants), Data flow; outline C of `plans/M19-20261221.md` with Design questions 8, 9 and 10

## Context

Abbasid techs such as Boot Camp or Algebra belong to a House of Wisdom wing and in the game cannot be researched before that wing, but the simulator lets any of them start once its age is reached; and the Military Wing gives free units the engine never spawns. This ticket adds the gate as a wait on a new `research` wait detail, and the grants as units spawned at the wing's completion instant (counted in population past supply and in `unitsProduced`), both driven by two new Abbasid overlay fields so English, which has neither field, cannot change.

## Scope

All paths are under the repo root. Code is read at `origin/main` (af59624), except what SGS-266 adds, which is described by its end state: `isAgeUpTech` (`effects.ts`); `advanceAge` (`age-up.ts`); research `complete` in `research.ts` calling `advanceAge` when `isAgeUpTech(entry) && entry.age === state.age` and the age is below the last; `nextLandmark` in `wait-detail.ts` also naming a wing in research; OpenAPI `info.version` 2.13.0 (this ticket adds its parts under 2.13.0 and does not bump the version). Contract names are those of the M19 design doc.

**Overlay fields** (`lib/aoe4-build-order/data-schema.ts`, `data.ts`): `civRulesFileSchema` and `CivData` gain two optional fields, both absent from `data/aoe4-build-order/rules/english.json`, so English `GameData` is unchanged. Each value is a hand value (`{ value, source, unverified }`, as `upgradeTargets` and `entryAgeOverrides` are), because the Abbasid rules file test requires `source` and `unverified` on every object with a `value` key:
- `techRequires`: tech baseId to the baseId of the tech that must be researched first.
- `researchGrants`: snapshot entry id to a record from unit baseId to a count; the schema rejects a count that is not an integer of at least 1.

`buildGameData` throws, naming the id, for: a `techRequires` key or value that names no technology baseId in the snapshot (`techRequires: unknown tech "<id>"`, both sides); a `researchGrants` key that is no snapshot entry id (`researchGrants: unknown entry "<id>"`); a granted unit baseId that is no unit (`researchGrants: unknown unit "<id>"`, checked as `checkStartingUnits` checks a unit baseId). The fields are read-only after load like the rest of `GameData`. A lookup by a step's tech baseId or an entry id reads own properties only, so an id such as `constructor` is never found in a record.

**Abbasid data** (`data/aoe4-build-order/rules/abbasid.json`): add both fields, every hand value with a non-empty `source` and a boolean `unverified` (wording is the implementer's):
- `techRequires`, 12 rows (key is the gated tech, value its wing): `fertile-crescent`, `agriculture`, `improved-processing` need `economic-wing`; `boot-camp`, `composite-bows`, `camel-support` need `military-wing`; `preservation-of-knowledge`, `algebra`, `public-libraries` need `culture-wing`; `city-planning`, `siege-directive`, `grand-bazaar` need `administration-wing`.
- `researchGrants`, 4 rows: `military-wing-1`: spearman 2, archer 2; `military-wing-2`: camel-rider 2; `military-wing-3`: handcannoneer 3; `military-wing-4`: handcannoneer 3, with `unverified: true` (design: unverified). The other wings and every other entry have no row.
Classification does not change: the gate is a wait, not an issue, and `classifyTechnology` does not read the field. Note for tests: Fertile Crescent and Preservation of Knowledge are rejected for their cost effects and Improved Processing and Grand Bazaar for `unknown` effects until other tickets or never, so a simulation test of the gate uses a tech that is accepted at the base (for example `boot-camp`, `algebra`, `agriculture`, `city-planning`); the data test covers every row.

**The `research` wait** (`model.ts`, `wait-detail.ts`): `StepWaitDetail` adds `{ kind: 'research'; tech: WaitBuilding }` (`{ baseId, name }`, the required tech); `techWait(state, baseId)` builds it with the name from the snapshot, as `named` does for buildings. `waitReasonOf` maps it to `prerequisite`; `waitTargetKey` is `research:<baseId>`; `waitDetailText` is the required tech's name (design: "text is the tech name"). Update the `StepWaitDetail` doc comment.

**Gate in the handler** (`research.ts`, `researchHandler`): after the age check that returns when `researchEntry` is undefined and before the candidate-building check, when `civData.techRequires` has a row for `step.tech` and that baseId is not in `state.researched`, return `{ started: false, waitingOn: 'prerequisite', detail: techWait(state, <required baseId>) }` with no `reserve`, like the age wait. A met row, or a tech with no row (every English tech), takes today's path unchanged. The step starts at the instant the wing's completion records it in `state.researched`: that instant is an event, so the step is re-offered then, and it needs no new wake. A wing never researched leaves the step waiting to the horizon, reported by the existing `step-stuck` warning.

**Grants** (`research.ts`, `researchItem`'s `complete`; `simulate.ts`): `simulate.ts` builds `stepHandlers` from `researchHandler` at load, so `research.ts` cannot import `spawnUnit` at runtime (a cycle that throws on load in any test importing `research.ts` first). The engine therefore hands research completion its spawn function: add an `EngineState` member set in `createEngine` beside `schedule`, calling `spawnUnit` (the implementer names it and records the name; no other ticket uses it). In `complete`, after the age advance SGS-266 adds and before `markCompleted`, for `civData.researchGrants` of `entry.id`, in the row's key order and for each count: resolve the unit with `resolveUnitEntry(baseId, state)` (so a Dark Age grant spawns `archer-2` and `military-wing-3` grants `handcannoneer-4`, the only handcannoneer entry), add that entry's popcap to `state.population`, then spawn it at the completing House of Wisdom instance (the `at` argument of `complete`). No supply check: grants count toward population past supply and appear in `unitsProduced` through the existing spawn path. The completion order is therefore: `researchedIds`, `convertUnits`, `researched`, research marker, `advanceAge` when it applies, grants, `markCompleted`. The docs state this order; no test can observe the grants' place relative to `advanceAge`, since `resolveUnitEntry`, `recordUnits` and `spawnUnit` do not read `state.age`. Note for tests: shipped Abbasid data has no `upgradeTargets` row (`abbasid-data.test.ts` pins it to `{}`), so the test that a later unit upgrade converts granted units builds its `GameData` with `buildGameData` over a copy of the Abbasid civ data with an added `upgradeTargets` row.

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code, no measured numbers; searched `docs/`, `README.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`, `data/aoe4-build-order/README.md`, `components/`, `pages/`):
- `docs/aoe4-build-order.md`: the `research` step's "It checks, in order: ..." paragraph (gains the required-tech check between the age and the building) and its closing sentence listing what the step waits on and reserves ("waits, reserving nothing, while no target instance exists or while no entry of the tech is at or below the current age"); "A completed research adds a marker ..." (grants, and the completion order); the Model rules sentence in the Steps section that lists the order of checks ("an age, then a missing building, then villagers or population, ...") and its examples of what `waitingFor` names; the loader bullet that lists the overlay file's fields ("`supply`, `effects`, `upgradeTargets` and the optional `entryAgeOverrides`"), which gains `techRequires` and `researchGrants`.
- `docs/aoe4-build-order-format.md`: the `prerequisite` row of the wait-reason table (`research` also waits on an unresearched required tech, and its `waitingFor` kinds gain `research`); the sentence "The order is an age, then a missing building ..." ; the wait-details table (a `research` row: fields `tech`, given when the tech's required tech is not researched); "Targets match by kind and ..." and "`age`, `building` and `building-busy` entries count under `prerequisite`" (add `research`).
- `docs/api/openapi.json`: the `StepWaitDetail` description ("age, building and building-busy count under prerequisite") and a new `research` variant with described properties, closed, every property required; the `waitBreakdown` and `waitingFor` descriptions only if they list the kinds (search found none that do).
- `data/aoe4-build-order/README.md`: the file table row for `data/aoe4-build-order/rules/abbasid.json` (its field list), and a short paragraph beside the `entryAgeOverrides` one: what `techRequires` and `researchGrants` mean, that a grant row is keyed by entry id and spawns at the wing's completion, and the load errors.
- `lib/aoe4-build-order/README.md`: the `wait-detail.ts` bullet's list of builders (gains `techWait`) and the `research.ts` bullet (gate and grants); `ARCHITECTURE.md` "AoE4 wait wording" row only if it lists the builders (it names "the detail builders" generically; leave it if so).
- Comments at the seam: the `StepWaitDetail` doc comment in `model.ts`; the `researchHandler` doc comment ("pays for the tech on the first free candidate instance, or reports what the step waits on").
- `components/apps/aoe4-build-order/page-help.tsx` and `docs/aoe4-build-order-ui.md` describe waits only as "what the step is waiting for" text, so they stay true.

**Existing tests** (rule: a test of the changed behavior gets the new expected value; any other test keeps its assertion). Found by search, as examples, not a closed list; the implementer lists every test it edits:
- every test that pins the set of `StepWaitDetail` kinds or variants gains the new one: `acceptance/aoe4-simulate-api-contract.spec.ts` ("every StepWaitDetail variant is closed ..." lists the `kind` consts in order; "StepWaitDetail variant keys match the schema variants" and the `DetailKeys` tuple above it), and any other spec that enumerates kinds;
- `lib/aoe4-build-order/wait-detail.test.ts` (the `waitDetailText`, `waitReasonOf` and `waitTargetKey` tables gain `research` rows; the builder tests gain `techWait`);
- `lib/aoe4-build-order/abbasid-data.test.ts` "gives every hand value a source and a verified flag" pins the count of hand values (`toHaveLength(9)` at the base, higher once SGS-266's siblings land) and takes the count the new rows add (the implementer records it; sibling M19 tickets add rows too, so a conflict here is mechanical);
- no other existing test researches a gated Abbasid tech (search for the 12 baseIds in `*.test.ts`, `*.spec.ts` and the shipped builds and search templates found none), and no English test depends on the change.

**Out of scope:** cost effects and `techEffectOverrides` (Fertile Crescent's price and effect); wing age-up and the age wait naming a wing (SGS-266); berries and no boar; Golden Age and the orchard; the Eco Wing 2TC build; a validation issue for a gated tech (the gate is a wait); a per-tech building gate beyond `techRequires`; any UI change beyond the text a new wait kind already gets through `waitDetailText`.

## Diagrams

Changes the research handler's check order and the research completion order in the engine loop.

```mermaid
flowchart TD
  subgraph read
    O[research step offered] --> E{entry at or below the age?}
    E -- no --> AW[age wait]
    E -- yes --> G{techRequires row and required tech not in state.researched?}
    G -- yes --> RW[research wait: techWait, reserves nothing]
    G -- no --> B[building, cost, free-instance checks as today]
  end
  subgraph act
    B --> P[pay, push research item on the instance]
    P --> C[research completes]
    C --> R1[researchedIds, convertUnits, researched, research marker]
    R1 --> AG[advanceAge when an age-up tech]
    AG --> GR[grants: resolveUnitEntry, population plus popcap, spawn at the instance]
  end
  subgraph record
    GR --> M[markCompleted]
    M --> RE[gated step re-offered at this instant: started, wait ended]
  end
```

## Acceptance criteria

- [ ] Loading: `rules/abbasid.json` passes `civRulesFileSchema`, and its `techRequires` has exactly the 12 rows of Scope (a test pins each key and its wing, which are design inputs) and its `researchGrants` the 4 rows of Scope (each unit baseId and count pinned), every hand value with a non-empty `source` and a boolean `unverified` and the `military-wing-4` row `unverified: true`. English `data/aoe4-build-order/rules/english.json` has neither field and its `GameData` has no `techRequires` or `researchGrants`.
- [ ] Load errors: `buildGameData` throws, naming the id, for a `techRequires` key that is no technology baseId, for a `techRequires` value that is no technology baseId (a separate case), for a `researchGrants` key that is no entry id, and for a granted unit baseId that is no unit (such as a building baseId); the schema rejects a grant count of 0, a non-integer count, and a row missing `source` or `unverified`. A test fails if either side of `techRequires` goes unchecked.
- [ ] `techWait`, `waitReasonOf`, `waitTargetKey` and `waitDetailText` handle `research`: the detail is `{ kind: 'research', tech: { baseId, name } }` with the snapshot name; the reason is `prerequisite`; two details with the same tech share a key and details for two techs do not, and a `research` and a `building` detail never share a key even for the same baseId; the text is the required tech's name.
- [ ] Gate wait: on Abbasid data, with the age of a gated tech reached by another route and its wing not researched (for example `boot-camp` in the Feudal Age with `military-wing` not researched), the `research` step reports `waitingOn: 'prerequisite'` with `waitingFor` a `research` detail naming the wing, and its `waitDetails` and `waitBreakdown.prerequisite` count the seconds waited. A test fails if the check is skipped (the step starts).
- [ ] Gate release: with the wing itself in research when the gated step is offered, the gated step starts at the wing's completion instant, not before and not at the next sample, and its wait ends there. A test fails if the step starts later than that instant.
- [ ] Gate order: a gated tech whose age is not reached reports the `age` wait, not the `research` wait (in the Dark Age with `boot-camp`, even while the wing is in research); a gated tech with the age reached and no House of Wisdom built reports the `research` wait, not the `building` wait. A test fails if the gate sits before the age check or after the building check.
- [ ] The `research` wait reserves nothing: while a step waits on the gate, a producer's non-villager order still pays its next unit when the bank covers the unit, including when the bank would then not cover the gated tech's cost. A test fails if the wait returns a reserve.
- [ ] A gated tech whose wing is never researched stays waiting to the horizon: status `waiting`, `waitingFor` the `research` detail, and the existing `step-stuck` warning is raised for it; no other issue or error.
- [ ] A tech with no `techRequires` row (every English tech, and an Abbasid tech outside the 12) and a gated tech whose wing is researched take today's path: their start times, costs and wait details equal those of the same build run with the field removed from the data.
- [ ] Grants: researching `military-wing` in the Dark Age adds 2 spearmen and 2 archers at its completion instant, at the tiers `resolveUnitEntry` picks (`spearman-1` and `archer-2`), visible in `unitsProduced` from that instant and not before, and they are counted in `population`. A second test starts with population equal to supply and still gets the units (the population exceeds supply by the granted popcap, and no `population` wait is reported for the grant). A test fails if the grant waits on supply, is not recorded in `unitsProduced`, or does not add to `population`.
- [ ] Grants per entry: `military-wing-2` grants camel riders and `military-wing-3` and `military-wing-4` grant handcannoneers at the counts in the data, each at the one unit entry that exists for its age; another wing's completion and any tech with no row add no unit; a `military-wing-2` completion in the Feudal Age advances the age to Castle and adds its camel riders (whose only entries are age 3 and up) at that same completion instant. A test fails if a row is applied to the wrong entry. (respec 1)
- [ ] Grant units follow the rules of any spawned unit: a later unit-upgrade research converts the granted units to the new tier (`convertUnits` sees them in `state.spawned`), and the same build gives the same result on repeat (A3).
- [ ] English is unchanged: every pre-existing test of an English result keeps its assertion, and the loading test of the first criterion asserts English `GameData` has no `techRequires` or `researchGrants` (no English row exists, so the new paths never run). (respec 1)
- [ ] Over the real route, an Abbasid build that holds a gated tech past an unresearched wing answers 200 and a body that validates against the document's `SimulationResult` and whose `waitDetails` has an entry of kind `research`; `docs/api/openapi.json` `StepWaitDetail` has a closed, fully described `research` variant that requires `kind` and `tech`; `info.version` is still the version SGS-266 set.
- [ ] No doc names the old behavior: no section of `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`, `data/aoe4-build-order/README.md` or `lib/aoe4-build-order/README.md` lists the wait details or overlay fields without `research`, `techRequires` and `researchGrants`; the docs state that the gate is a wait reserving nothing, checked after the age and before the building, and the completion order with grants (reviewer checks the listed sites).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-21

- Underspecified: the Grants-per-entry criterion claimed the grant "follows the age advance", an order no test can observe; the English criterion asked for a base-versus-head result comparison recorded in the report, which no test runs.
- Changed: the Grants-per-entry criterion now states the observable case (a Feudal `military-wing-2` completion moves the age to Castle and adds its camel riders at the same instant); the English criterion now rests on the unchanged English tests plus the loading test that English `GameData` has neither field; Scope says the completion order is a docs statement only and that the unit-upgrade conversion test builds its own `GameData` with an `upgradeTargets` row.
- Branch work: no branch exists yet.

## Rework 1 - 2026-12-21 (review)
Source: reports/SGS-268-review-6.md; passed tips: none; bounced tip: 5b63a20abfb751b542d5cfe838517490ced04cb7

### Required fixes
- [x] lib/aoe4-build-order/wait-detail.test.ts:44 - Add mutation-record item rows, each with its own failing break and failing `file:line`, for `wait-detail.test.ts:44` (for example `waitDetailText` returning `` `the ${detail.tech.name}` ``) and `:65`, `research-gate.test.ts:89`, `:90`, `:119`, `:120`, `:121` and `abbasid-data.test.ts:198`, `:199`, `:200`, `:201`. Add claim rows for `research-gate.test.ts:91` ("as it runs with techRequires removed"), `research-gate.test.ts:122` ("at the one entry of the unit for that age", with B20 run against `research-gate.test.ts:125`), and `abbasid-data.test.ts:202` ("throws on load"). Refresh the `Built from:` line if any test text changes.
- [x] lib/aoe4-build-order/research-gate.test.ts:134 - Replace the inline `result.unitsProduced.find((s) => s.unitId === 'camel-rider-3')?.counts[sampleIndex(result, 100)]` with `tierCountAt(result, 'camel-rider-3', 100)`, imported from `./test-helpers`, keeping `.toBe(2)`. Precondition: 0 camel riders at 95. Value goes from 0 to 2 at 100. It fails when `grantUnits(state, entry, at)` at `research.ts:42` is removed.

## Rework 2 - 2026-12-22 (rebase)
Source: PR #274 is not mergeable after #273 (SGS-267) merged: `gh pr merge` refused (the merge commit cannot be cleanly created); passed tips: review=a7824008a0b39829f75a73914a5144682b804e85, acceptance-test=c3c036881201315babdb3fb8d1be4495326ce3aa; bounced tip: c3c036881201315babdb3fb8d1be4495326ce3aa

### Required fixes
- [x] Merge `origin/main` into `sgs-268-wing-gating-grants` as a merge commit, resolve the conflicts (SGS-267 added `techEffectOverrides`, cost effects, and the hand-value count in `abbasid-data.test.ts`), fix what the base change broke, and run the tests. The PR is open: never rebase or force-push the branch.

## Rework 3 - 2026-12-22 (review, text)
Source: reports/SGS-268-review-11.md; passed tips: none; bounced tip: f5e406d52a880352ead35c96b3baf221cc2380fe

### Required fixes
- [x] data/aoe4-build-order/rules/abbasid.json:109 - (text) replace the line `  },  "techRequires": {` with two lines, verbatim: `  },` then `  "techRequires": {` (the `techEffectOverrides` object closes there and `techRequires` follows with its 12 rows unchanged)
