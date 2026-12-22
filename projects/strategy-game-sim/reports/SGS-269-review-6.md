# SGS-269 review 6

- Ticket: SGS-269 (Abbasid berry bonuses, and no boar), risk standard, Type Feature.
- Branch `sgs-269-berries-no-boar`, tip `07b81524eec407fdce9b2d2b29aca9e4d231b34e` (one commit), base `origin/main`. Full review (first review of this ticket).
- Scratch: `worktrees/review-sgs-269-berries-no-boar`.

## Blocking findings

1. `lib/aoe4-build-order/forbidden-nodes.test.ts:21` - checklist(AoE4 build order) - `cycleRate` is a byte-for-byte copy of the helper at `lib/aoe4-build-order/gather.test.ts:14-16` (same name, same signature, same body). REPO.md Review checklist, AoE4 build order: "A helper, constant or tolerance copied from another `lib/aoe4-build-order/` module is blocking: import or extract it instead". It is the trip-model oracle both files check `effectiveGatherRate` against, so the two copies can drift apart (for example when the model gains a move-speed term) and one file then checks a different formula. jscpd did not flag it because it is three lines. Direction: export `cycleRate` from `lib/aoe4-build-order/test-helpers.ts` (beside `tripInputsOf`, `test-helpers.ts:164`), delete the local copies in both `forbidden-nodes.test.ts` and `gather.test.ts`, and import it in both. This is a structure-only change to `gather.test.ts`; no assertion changes.

2. `docs/aoe4-build-order.md:140` - contract (text) - the sentence the diff adds ends "and English, with no such row, gathers berries at the base rate." The code does not make that true: `rules/base.json` lists `foodGatherRate` in the berry node's `rateProperties`, and the English snapshot carries five `foodGatherRate` technology effects (`data/aoe4-build-order/aoe4world/english.json`), so once an English build researches one of them its berry rate is above the base rate (`gather.ts:22` `applyAll` over `rateProperties`). What the code guarantees, and what the tests "leaves the English %s rate as it is without the overlay rows" check, is that English has no civ berry bonus. Direction: replace the paragraph's last sentence with exactly:
   "The berry node lists `berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English, with no such row, has no civ berry bonus."
   Facts kept: the berry node lists `berryCarryCapacity` in `capacityProperties`; the bonus changes no other node's capacity; English has no such row. The fact dropped is the defect ("gathers berries at the base rate").

## Acceptance criteria

1. Abbasid berry rate = trip model with base rate x1.25 and base capacity +3, other nodes and English unchanged: **pass**. `forbidden-nodes.test.ts:31-43` reads the base values from `ABBASID.base.gatherNodes.berry` and compares against rates with the overlay rows removed; b02 and b03 in the record fail it separately (rate only, capacity only).
2. `berryCarryCapacity` supported and listed on the berry node alone: **pass**. `forbidden-nodes.test.ts:45-49`, breaks b10 and b06.
3. Abbasid boar in each of the nine positions gives exactly one `unavailable-node` naming the civ and boar, with no result: **pass**. `forbidden-nodes.test.ts:112-120` (`it.each(places)`, one row per position). Record b30 to b38 each leave one position unchecked and each fails its own row. I traced every position in `schema.ts`: `stepUnion` `node()` (422), `triggerSchema(catalog)` (383), `startSchema(catalog).rally` (514), `startVillagersSchema(catalog)` (505).
4. Abbasid `boar: 0`, omitted `start.villagers`, and `inputs.nodeAmounts.boar` raise no issue; English accepts every position and simulates: **pass**. Count 0 at `:126`. `nodeAmounts` at `:130`. The omitted case is covered as a side effect: every step row in `places` uses `start: { rally: 'sheep' }` with no villagers and asserts exactly one issue at `:116`. English validation at `:122`. Simulation is observed for one position only, the API 200 at `simulate-api.acceptance.test.ts:72`. Validation is the only gate the diff changes and the engine is untouched, so I accept this. See Notes.
5. Malformed `boar#2` keeps `invalid` with no `unavailable-node`; the near-miss suggestion is not `boar` on Abbasid and is `boar` on English: **pass**. `:135-150`; b46 is the rejected alternative (forbidden check first), and b48 to b50 cover the suggestion.
6. Pasted Abbasid text gives the issue on its line; English validates: **pass**. `:153-163`, b51.
7. `catalog.forbiddenNodes` and the filtered `nodes`/`finiteNodes` in constant order: **pass**. `forbidden-nodes.test.ts:53-73` and `step-options.test.ts:28-34`.
8. Schema rejects a non-gather id; a file without the field loads with `[]`: **pass**. `:77-86` and `:53-55`.
9. Real simulate route answers 400 with `unavailable-node`; OpenAPI enum and description; English examples unchanged: **pass**. `simulate-api.acceptance.test.ts:67-73` pins the whole issue. The `openapi.json` diff adds the enum member and the description clause, and the version stays 2.13.0. No existing API assertion changed.
10. (respec 1) English data gains nothing, and the existing English tests pass with unchanged assertions: **pass**. `english.json` is not in the diff. The only pre-existing assertions edited are the berry row in `data.acceptance.test.ts` and two Abbasid tests in `abbasid-data.test.ts`. I ran `vitest run lib/aoe4-build-order` in the scratch: 81 files passed, 1 skipped, 2953 tests passed, 2 skipped (the `BLOB_LIVE` pair).
11. Docs: no site says Abbasid has no effects, and each rule is stated: **pass**, apart from blocking finding 2 (one sentence overclaims). Checked `docs/aoe4-build-order.md` (rules paragraph, Gather rates, Coverage, Technologies), `docs/aoe4-build-order-format.md` (Node references, issue table) and `data/aoe4-build-order/README.md` (the abbasid row and the `forbiddenNodes` paragraph).
12. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. 1.25, 3 and `boar` are in `rules/abbasid.json` and `rules/base.json`, each with a source and `unverified: true`. The code adds no literals.
- A2 (resources never negative): holds. No spending path changed.
- A3 (determinism): holds. No randomness or clock. `triggerSchema`, `startSchema` and `startVillagersSchema` are now built per catalog inside `orderObject`, which stays cached per catalog in a WeakMap (`schema.ts:573-583`).

## Pre-existing tests edited

- `data.acceptance.test.ts:76` berry `capacityProperties`; `abbasid-data.test.ts:69` count 9 to 12; `abbasid-data.test.ts:86-93` effects `[]` to the two rows (upgrade-target assertions untouched). All three fall under the ticket's rule "a test of the changed behavior gets the new expected value". `step-options.test.ts` and `simulate-api.acceptance.test.ts` only gain tests. No unauthorised edit.

## Mutation record

- `mutation-items.sh check <task checkout> origin/main SGS-269-implementer-5.md` printed nothing (every item has a row with a failing line, and the hash is current). There is no acceptance-test report, so I used no `--skip-hash` or `--skip-item`.
- I read the claim rows against the test names in `forbidden-nodes.test.ts`, `step-options.test.ts:28`, `simulate-api.acceptance.test.ts:67` and `abbasid-data.test.ts:86`. Each claim's failing line is an assertion that checks that claim, and no break was run against code that changed after it was recorded (one commit).

## Contract

- The names match design M19 Modules and Contracts: `forbiddenNodes` on `CivData`/`civRulesFileSchema`/`BuildOrderCatalog`, issue `unavailable-node`, `berryCarryCapacity` in `SUPPORTED_EFFECT_PROPERTIES`, and the message form `<civ name> villagers cannot gather <node>`.
- Scope: the diff has no UI code, no `golang/`, no OpenAPI version bump, and no check on `inputs.nodeAmounts`.
- No open question is answered with an invented constant.
- Spec-checklist: Contracts, Scope, Naming and A1-A3 hold. S1-S3, W and H do not apply (paths not touched).

## Lint and build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx next build`: passed.

## Bot reconciliation

There is no review bot CLI (`reviewBot.cli` is empty) and no rules file, so there was nothing to reconcile.

## UI inspection

Not run. The diff changes no component, style or markup file. The only UI-visible effect is that Abbasid's `catalog.nodes`/`finiteNodes` pickers no longer list boar, and the step and start tables read those lists unchanged. `catalog.defaultStart` drops zero counts (`schema.ts:220`), so the "Customize start" row never holds a `boar` pair the picker lacks.

## Non-blocking notes

- An Abbasid order pasted with `boar` shows the picker option as "boar (unknown)" (`step-table.tsx:118`, `selectChoices`), alongside the `unavailable-node` issue. The ticket rules out UI changes; a possible follow-up is to label it as unavailable.
- Like `inputs.nodeAmounts`, the other node-keyed inputs (`inputs.trips` keys, `houseBuilderSource`, `schema.ts:712-715`) accept `boar` on Abbasid. This is harmless, since no villager is ever on boar, and consistent with the rule that inputs are not checked per civ.
- The issue table row says the message "reads `<civ name> villagers cannot gather <node>`". The full message carries the usual location prefix and field suffix (`steps[0]: ... boar in to`, pinned at `simulate-api.acceptance.test.ts:71`), as other issues do. That is accurate enough as the core text.
- Criterion 4's "and simulate" for English is observed through one position only (API 200). Validation is the only changed gate, so I accepted it.
- `orderOf` in `forbidden-nodes.test.ts:88` is close to `buildOrder` in `test-helpers.ts:75`, which hard-codes `civ: 'english'`. It is not a copy, since it takes the civ.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (17 files): `effects.ts`, `data.ts`, `data-schema.ts`, `model.ts`, `schema.ts`, `step-options.ts`, `rules/base.json`, `rules/abbasid.json`, the three docs, `openapi.json`, the README, and the five test files.
- Also read the consumers of `catalog.nodes`/`finiteNodes`: `step-table.tsx`, `step-table-model.ts` and `cap-test-helpers.ts`.
- Did not load the page in a browser, because no UI files changed.
- No acceptance (Playwright) runs, per role.
- REPO.md Review checklist: I applied "Every diff" (build run; page load skipped as above) and "AoE4 build order" (finding 1; engine-rule doc check, finding 2).

## Required fixes

- [ ] lib/aoe4-build-order/forbidden-nodes.test.ts:21 - Export `cycleRate` from `lib/aoe4-build-order/test-helpers.ts`, delete the local copies in `forbidden-nodes.test.ts:21-23` and `gather.test.ts:14-16`, and import it in both files (structure only; no assertion changes).
- [ ] docs/aoe4-build-order.md:140 - (text) Replace the sentence "The berry node lists `berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English, with no such row, gathers berries at the base rate." with exactly:
  "The berry node lists `berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English, with no such row, has no civ berry bonus."

## Verdict

verdict: REQUEST_CHANGES
tip: 07b81524eec407fdce9b2d2b29aca9e4d231b34e
text-only: no
