# SGS-269: Abbasid berry bonuses, and no boar (`forbiddenNodes`, `unavailable-node`)

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M19
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none (the trip model, the effect evaluation, the catalog and the validation schema run for real in every test here; no test fakes an external service or library)
- **LOC estimate**: 90 (business logic: `schema.ts` threading the catalog into the node-ref checks and the new issue about 40, `step-options.ts` filtered pickers about 10, `data.ts` and `data-schema.ts` the optional field about 15, `model.ts` and `effects.ts` about 5, `buildOrderCatalog` about 5; tests, docs, OpenAPI and `rules/*.json` data excluded)
- **Depends on**: SGS-266
- **On merge**: none
- **Source**: M19.2 (berry bonuses, no boar) and M19.5 (format doc issue codes, OpenAPI enum, unit tests) of `MILESTONES.md`; `design/M19.md` Contracts (Overlay fields `forbiddenNodes`, civ overlay `effects` rows, Issue `unavailable-node`, Catalog), Behavior rules (node ref), Defaults; outline D of `plans/M19-20261221.md` with Design questions 11 and 12

## Context

The Abbasid Dynasty gathers berries faster (+25% rate) and carries more from them (+3), and its villagers cannot hunt boar, yet today the Abbasid data models neither: berries gather at the base rate and an Abbasid build may name `boar` in any node field and simulate. This ticket adds the two berry overlay rows and a per-civ `forbiddenNodes` list that makes a boar reference an `unavailable-node` validation issue and removes boar from the Abbasid pickers; English has no such rows, so its results and issues must not change.

## Scope

All paths are under the repo root; code is read at `origin/main`, except that the OpenAPI version (2.13.0), the removal of `unmodeled-age-up` from the issue-code union and enum, and `BuildOrderCatalog.ageUpTechs` are the end state of SGS-266. Contract names are those of the M19 design doc (state dir, not in the code repo).

**Berry bonuses** (data and one property name):
- `lib/aoe4-build-order/effects.ts`: add `berryCarryCapacity` to `SUPPORTED_EFFECT_PROPERTIES` (design Contracts; `data.test.ts` "overlay rows use supported properties" requires every overlay row's property to be in the set).
- `data/aoe4-build-order/rules/base.json`: add `berryCarryCapacity` to the berry node's `capacityProperties`, after `carryCapacity`. `lib/aoe4-build-order/gather.ts` (`effectiveGatherRate`) already folds every listed property into the node's rate and capacity, so no code change is needed there. No English row names the property, so English is unchanged; no other node lists it, so no other node's capacity changes.
- `data/aoe4-build-order/rules/abbasid.json`: the `effects` array (empty today) gains two overlay rows, each `grantedBy: 'civ'`, `type: 'passive'`, selecting id `villager`, each with its own `source` and `unverified`: `berryGatherRate` `multiply` 1.25, and `berryCarryCapacity` `change` 3 (design). The implementer writes each `source` from what it actually read for the value; with no readable page the source says the value comes from the owner-approved M19 design, and `unverified` is `true`.

**No boar** (`lib/aoe4-build-order/{data-schema,data,model,schema,step-options}.ts`):
- `civRulesFileSchema` (`data-schema.ts`) and `CivData` (`data.ts`) gain the optional `forbiddenNodes`, absent for English: a hand value (`value`, `source`, `unverified`, as `startingState.buildings` is) holding an array of `GatherNodeId`. An id that is not a gather node fails the file schema (design load error "unknown node id"); the schema is checked by the existing civ-rules schema tests' pattern. `data/aoe4-build-order/rules/abbasid.json` gets `forbiddenNodes` with value `["boar"]`; its `startingState.villagers.boar: 0` row stays.
- `BuildOrderCatalog` (`schema.ts`) gains `forbiddenNodes: readonly GatherNodeId[]`, from the civ data (`[]` for English), with a doc comment in the style of `landmarks`; `buildOrderCatalog` fills it.
- `BuildOrderIssue.code` (`model.ts`) gains `unavailable-node`.
- Node-ref validation: `nodeAt` (`schema.ts`) takes no catalog today and is called from module-level schemas as well as from `stepUnion`. Thread the catalog (possibly undefined, as `stepUnion` already allows) to every place a node ref is validated for a build order: a step's `rally`, `to`, `from` and `then` (`stepUnion`), `start.rally` (`startSchema`), a `depleted` trigger's `node` (`triggerSchema`), and a `start.villagers` key whose count is above 0 (`startVillagersSchema`; a count of 0 is allowed, since the Abbasid default start names `boar: 0`). A ref that passes today's `nodeRefIssue` check and whose node (the part before any `#`) is in `catalog.forbiddenNodes` gives an issue with code `unavailable-node`, a message naming the civ and the node (the design's form is "`<civ name> villagers cannot gather <node>`"; wording is the implementer's, with `CIV_NAMES` for the civ name), placed like the other node-ref issues (the step, or `start`). A ref that is already invalid (unknown, a bad `#` form) keeps its existing issue. A `catalog` of `undefined` raises nothing new. `inputs.nodeAmounts` is not checked (inputs are not per civ, plan Q11), so `inputs.nodeAmounts.boar` is accepted on Abbasid as it is today.
- The `unknown-id` suggestion built for a bad node ref (the `choices` in `nodeAt`) must not suggest a forbidden node.
- Pickers (plan Q12): `stepOptions` (`step-options.ts`) builds `nodes` and `finiteNodes` from the civ's data, dropping the forbidden nodes and keeping the rest in `NODE_REFS` / `FINITE_NODE_REFS` order; English is unchanged. `buildOrderCatalog` spreads these, so `catalog.nodes` and `catalog.finiteNodes` are filtered. The step table and the start table read these lists, so Abbasid never offers boar; no UI code change is expected.

**Existing tests** (rule: a test of the changed behavior gets the new expected value; any other test keeps its assertions). Found by search, as examples, not a closed list (the implementer lists every test it edits):
- `lib/aoe4-build-order/data.acceptance.test.ts` "gather node rates, capacities, properties ..." pins the berry node's `capacityProperties` as `['carryCapacity']`: the berry row takes the new list, every other row is unchanged;
- `lib/aoe4-build-order/abbasid-data.test.ts`: "models no effects and no upgrade targets" asserts `civData.effects` is `[]` (the effects assertion becomes the two berry rows; the upgrade-target assertion stays), and "gives every hand value a source and a verified flag" pins the number of hand-value objects (`toHaveLength(9)`), which takes the new count once the two rows and `forbiddenNodes` are added; sibling M19 tickets add rows to the same file, so a rebase conflict on that count is mechanical;
- `lib/aoe4-build-order/step-options.test.ts` "lists the fixed choices" runs on English (`nodes` equals `NODE_REFS`) and keeps its assertion; an Abbasid case is added;
- `schema.test.ts` tests that call `buildOrderCatalog` or `catalog.landmarks` keep their assertions (the new field is additive); a test that pins a whole catalog or `BuildOrderIssue.code` list takes the new member.
Search found no English test whose result depends on this change.

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code, no measured numbers):
- `docs/aoe4-build-order.md`: the hand-entered rules paragraph "Abbasid has no effects and no upgrade targets yet" (it now has two civ effects and the optional `forbiddenNodes`; the optional-field list names it); the "Gather rates" paragraph (Abbasid berries gather faster and carry more, stated as a rule without restating the data values, as that paragraph says rates live in `data/aoe4-build-order/rules/base.json`); the Technologies list of `SUPPORTED_EFFECT_PROPERTIES` (gains `berryCarryCapacity`); the model rule that names the finite nodes and the gather list "gathering sheep, berries, hunt (deer and boar) ..." (boar is not gathered by every civ); the `CivData`/overlay description wherever it lists the fields.
- `docs/aoe4-build-order-format.md`: the issue-code table (add `unavailable-node`); the Node references section (the node-ref positions list and the sentence "Every node position gives the same issue for the same value" gain the civ-dependent boar case, and that `inputs.nodeAmounts` and the default start's `boar: 0` are not affected); the gather-node sentence ("Gather nodes ... `deer`, `boar` ...") stays true.
- `docs/api/openapi.json`: the `BuildOrderIssue.code` enum and its description gain `unavailable-node`. The catalog is not in the API, so `forbiddenNodes` is not. The version stays as SGS-266 set it; this ticket does not bump it.
- `data/aoe4-build-order/README.md`: the `data/aoe4-build-order/rules/abbasid.json` row ("no overlay effects" is untrue) and a short note on `forbiddenNodes` beside the `entryAgeOverrides` paragraph.
- Seam comments: the `nodeRefIssue` and `BuildOrderCatalog` doc comments if they name only what they check today. No `ARCHITECTURE.md` or `lib/aoe4-build-order/README.md` row names what changes (searched for the catalog, node refs and `nodeAt`); `docs/aoe4-build-order-ui.md` and `page-help.tsx` name no node list.

**Out of scope:** the Eco Wing 2TC build, cost effects, wing gating and grants, Golden Age, the orchard (other M19 tickets); a `boar` count in `inputs.nodeAmounts`; engine behavior for an unvalidated Abbasid order that names boar (the engine is reached only through validation); any UI change; an OpenAPI version bump.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] On Abbasid data the berry node's effective gather rate equals the trip-model value computed with the base berry rate times 1.25 and the base capacity plus 3 (the base values read from the data, not restated), so a test fails if only the rate or only the capacity is applied; the effective rate of every other node on Abbasid, and of every node (berry included) on English, equals the value it has with no civ overlay rows.
- [ ] `berryCarryCapacity` is in `SUPPORTED_EFFECT_PROPERTIES`, and a `berryCarryCapacity` row leaves the capacity of a non-berry node unchanged (a test fails if the property is listed on another node's `capacityProperties`).
- [ ] On Abbasid, `boar` in each of a `produce` step's `rally`, a `rally` step's `to`, a `build` step's `from` and `then`, a `move` step's `from` and `to`, `start.rally`, a `depleted` trigger's `node`, and a `start.villagers` key with count 1, yields exactly one issue with code `unavailable-node` for that field, whose text names the Abbasid civ and `boar`, and `checkBuildOrder` returns no result for the order. A test fails if any one of these positions is left unchecked.
- [ ] On Abbasid, `start.villagers` with `boar: 0`, an omitted `start.villagers`, and `inputs.nodeAmounts` with a `boar` amount raise no issue. On English, the same orders naming `boar` in every position above raise no issue and simulate.
- [ ] A forbidden ref that is also malformed keeps its existing issue and no `unavailable-node`: `boar#2` is the existing `invalid` issue. The `unknown-id` suggestion for a near-miss of `boar` on Abbasid is not `boar`, and on English it is.
- [ ] A pasted Abbasid text naming `boar` on a later line gives an `unavailable-node` issue carrying that line's number (placed like other step issues); the same text with the civ line English parses and validates.
- [ ] `catalog.forbiddenNodes` is `['boar']` for Abbasid and `[]` for English; Abbasid's `catalog.nodes` and `catalog.finiteNodes` contain no `boar` and are otherwise `NODE_REFS` / `FINITE_NODE_REFS` in the same order, and English's are equal to them.
- [ ] A civ rules file whose `forbiddenNodes` value names an id that is not a gather node fails `civRulesFileSchema`; a file without the field loads and gives `forbiddenNodes` `[]` in the catalog.
- [ ] Over the real simulate route, an Abbasid request naming `boar` answers 400 with the `unavailable-node` issue, and `docs/api/openapi.json` `BuildOrderIssue.code` lists `unavailable-node` and its description explains it; the English example requests are unchanged in status and body.
- [ ] (respec 1) The English data gains neither the new field nor the berry rows: the existing English unit and acceptance tests (shipped builds' simulation results, the catalog, issue lists) pass with their assertions unchanged, and English `catalog.forbiddenNodes` is `[]` (the catalog criterion above).
- [ ] No section of `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md` or `data/aoe4-build-order/README.md` says the Abbasid data has no effects, and the docs state each rule above: the Abbasid berry bonuses, `unavailable-node` and the positions it covers, and that the pickers omit forbidden nodes (reviewer checks the listed sites).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-21

- Underspecified: the English-unchanged criterion was met only by a comparison in the implementer's report, which no test observes and which gave no rule for what to compare.
- Changed: that criterion now requires the existing English unit and acceptance tests to pass with unchanged assertions, plus English `catalog.forbiddenNodes` `[]`; the report clause is gone. Scope is unchanged.
- No branch exists yet, so no branch work is affected.

## Rework 1 - 2026-12-21 (review)
Source: reports/SGS-269-review-6.md; passed tips: none; bounced tip: 07b81524eec407fdce9b2d2b29aca9e4d231b34e

### Required fixes
- [ ] lib/aoe4-build-order/forbidden-nodes.test.ts:21 - Export `cycleRate` from `lib/aoe4-build-order/test-helpers.ts`, delete the local copies in `forbidden-nodes.test.ts:21-23` and `gather.test.ts:14-16`, and import it in both files (structure only; no assertion changes).
- [ ] docs/aoe4-build-order.md:140 - (text) Replace the sentence "The berry node lists `berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English, with no such row, gathers berries at the base rate." with exactly:
  "The berry node lists `berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English, with no such row, has no civ berry bonus."

## Rework 2 - 2026-12-22 (rebase)
Source: reports/rebase-behind-sgs-269-berries-no-boar-1.md; passed tips: none; bounced tip: e9473f47a3d5ff84bcfce75ad9fa846b404e7ff4

### Required fixes
- [x] Merge `origin/main` into `sgs-269-berries-no-boar` as a merge commit, resolve the conflicts, fix what the base change broke, and run the tests. The PR is open: never rebase or force-push the branch.

## Rework 3 - 2026-12-22 (rebase)
Source: PR #275 is not mergeable after #274 (SGS-268) merged: `gh pr merge` refused (the merge commit cannot be cleanly created); passed tips: review=83332b251f57d3c5cb913003df6beb26dc579db8, acceptance-test=83332b251f57d3c5cb913003df6beb26dc579db8; bounced tip: 83332b251f57d3c5cb913003df6beb26dc579db8

### Required fixes
- [x] Merge `origin/main` into `sgs-269-berries-no-boar` as a merge commit, resolve the conflicts (SGS-268 added `techRequires`, `researchGrants`, the `research` wait detail, and its hand-value rows and docs), fix what the base change broke, and run the tests. The PR is open: never rebase or force-push the branch.
