# SGS-269 review 8

- Ticket: SGS-269 (Abbasid berry bonuses, and no boar), risk standard, Type Feature. Re-review after Rework 1 (bounced by review 6 at `07b81524`).
- Branch `sgs-269-berries-no-boar`, tip `3a69816a7617628734c2b985064f22dc910b3fb7` (two commits: `07b8152` feature, `3a69816` rework), base `origin/main`.
- Scope of this review: the caller asked for a full review. I reviewed the whole branch diff (`git diff origin/main...HEAD`, 19 files), and checked the rework delta (`07b8152..3a69816`) against each Required fix from review 6.
- Scratch: `worktrees/review-sgs-269-berries-no-boar`, removed after this report was written.

## Blocking findings

None.

## Rework 1 Required fixes

1. `cycleRate` shared helper: **landed**. `lib/aoe4-build-order/test-helpers.ts:27-29` exports `cycleRate` with the same body. The local copies are gone from `forbidden-nodes.test.ts` (old 21-23) and `gather.test.ts` (old 14-16), and both files now import it (`forbidden-nodes.test.ts:12`, `gather.test.ts:5`). No assertion changed in either file; the delta is imports and deletions only. The only place the formula still appears is `test-helpers.ts:28`. `effects-gather.acceptance.test.ts:12` has a different variant (`walk / speed`); it is not in the diff and is not a copy (see Notes).
2. `docs/aoe4-build-order.md:140` (text): **landed verbatim**. The sentence now reads "The berry node lists `berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English, with no such row, has no civ berry bonus." All three kept facts are still there: berry lists `berryCarryCapacity`, no other node's capacity changes, English has no such row.
3. The delta touches nothing else: `git diff 07b8152..3a69816` changes only `test-helpers.ts`, `forbidden-nodes.test.ts`, `gather.test.ts` and `docs/aoe4-build-order.md`.

## Acceptance criteria

1. Abbasid berry rate equals the trip model with base rate x1.25 and base capacity +3; other Abbasid nodes and all English nodes match the no-overlay value: **pass**. `forbidden-nodes.test.ts:27-39` reads the base values from `ABBASID.base.gatherNodes.berry`. The record's b02 and b03 (rate only, capacity only) each fail `:29`, and implementer 7 re-ran both against the shared helper.
2. `berryCarryCapacity` is supported and listed on the berry node alone: **pass**. `:41-45` (b10, b06).
3. Abbasid `boar` in each of the nine positions gives exactly one `unavailable-node` naming the civ and boar, and no result: **pass**. `:108-116` with `it.each(places)`. b30 to b38 each leave one position unchecked and each fails its own row. Traced in `schema.ts`: `stepUnion` `node()` (422), `triggerSchema(catalog)` (383, 427), `startSchema(catalog).rally` (514), `startVillagersSchema(catalog)` (505, forbid only when count > 0).
4. Abbasid `boar: 0`, omitted `start.villagers` and `inputs.nodeAmounts.boar` raise no issue; English accepts every position and simulates: **pass**. Count 0 at `:122-124`, `nodeAmounts` at `:126-129`. Every step row in `places` omits `start.villagers` and asserts exactly one issue (`:112`), which covers the omitted case. English is accepted in every position at `:118-120`, and simulates through the API 200 at `simulate-api.acceptance.test.ts:72`.
5. Malformed `boar#2` keeps `invalid` with no `unavailable-node`; the near-miss suggestion is not `boar` on Abbasid and is `boar` on English: **pass**. `:131-146` (b46 tests the rejected forbidden-first order; b48 to b50 cover the suggestion).
6. A pasted Abbasid text carries the issue on its line, and English validates: **pass**. `:149-160` (b51).
7. `catalog.forbiddenNodes` is `['boar']` / `[]`, and `nodes` / `finiteNodes` are filtered in constant order: **pass**. `forbidden-nodes.test.ts:48-69`, `step-options.test.ts:25-35`.
8. The schema rejects an id that is not a gather node, and a file without the field loads with `[]`: **pass**. `:72-82` and `:49-51`.
9. The real simulate route answers 400 with `unavailable-node`; the OpenAPI enum and description list it; English examples are unchanged: **pass**. `simulate-api.acceptance.test.ts:67-73`. In `openapi.json` the enum and description gain the member, and the version is unchanged.
10. (respec 1) English data gains nothing, and the existing English tests pass with unchanged assertions: **pass**. `english.json` is not in the diff. I ran `npm test` in the scratch: 137 files passed and 1 skipped, 4508 tests passed and 2 skipped (the `BLOB_LIVE` pair). The only pre-existing assertions edited are Abbasid or berry assertions, all allowed by the ticket's rule.
11. Docs state each rule, and none says Abbasid has no effects: **pass**. The one overclaiming sentence from review 6 is fixed. The other sites were rechecked: `docs/aoe4-build-order.md` rules paragraph, Gather rates, Coverage and Technologies; `docs/aoe4-build-order-format.md` Node references and the issue table; `data/aoe4-build-order/README.md` abbasid row and the `forbiddenNodes` paragraph.
12. No INVARIANTS.md regressions: **pass**.

## Invariants touched

- A1 (game numbers only from versioned data): holds. 1.25, 3 and `boar` live in `rules/abbasid.json` and `rules/base.json`, each with a source and `unverified: true`. The code adds no literal.
- A2 (resources never negative): holds. No spend path changed.
- A3 (determinism): holds. Nothing random or clock-based was added. The per-catalog `triggerSchema`, `startSchema` and `startVillagersSchema` are built inside `orderObject`, which is still cached per catalog.
- S1 to S3, W and H: their paths are not touched. Issue-list size is unchanged in kind: at most one issue per node field, under the existing issue handling.

## Pre-existing tests edited

- `data.acceptance.test.ts:76`, berry `capacityProperties`; `abbasid-data.test.ts:69`, count 9 to 12; `abbasid-data.test.ts:86-93`, effects. All three fall under the ticket rule "a test of the changed behavior gets the new expected value".
- `gather.test.ts`: structure only (the local helper removed and imported), as review 6 directed; no assertion changed.
- No unauthorised edit.

## Mutation record

- `mutation-items.sh check <task checkout> origin/main SGS-269-implementer-5.md SGS-269-implementer-7.md` printed nothing. Every item has a row with a failing line, and the newest hash is current. No acceptance-test report exists for this ticket, so I used no `--skip-hash` or `--skip-item`.
- I read the shifted line numbers in the report 7 table against `forbidden-nodes.test.ts` at the tip, and they match: `:29`, `:34`, `:110` to `:115`, `:136`, `:143` to `:145`, `:154`.
- No test body or production code changed after the report 5 breaks ran. The one helper that moved was re-checked in report 7 with b02, b03 and a `cycleRate` break that `gather.test.ts:28` and `:35` catch.
- Claim rows checked against the test names; each failing line asserts its claim.

## Contract

- Names match design M19 Modules and Contracts: `forbiddenNodes` on `CivData`, `civRulesFileSchema` and `BuildOrderCatalog`; issue `unavailable-node`; `berryCarryCapacity` in `SUPPORTED_EFFECT_PROPERTIES`; and the message form `<civ name> villagers cannot gather <node>`.
- Scope: no UI code, no `golang/`, no OpenAPI version bump, and no `inputs.nodeAmounts` check.
- No open question is answered with an invented constant.
- Spec-checklist: Contracts, Scope, Naming and A1 to A3 hold.

## Lint and build

- `npx tsc --noEmit`: clean. `npm run lint:dup`: 0 clones.
- `npx next build`: passed (scratch, tip `3a69816`).
- `npm test`: passed (counts above).

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so there is nothing to reconcile.

## UI inspection

Not run. The diff changes no component, style or markup file. The only UI-visible effect is that the Abbasid pickers no longer list boar, and they read `catalog.nodes` / `finiteNodes` unchanged (`step-table.tsx:168,257,275`).

## Non-blocking notes

- `test-helpers.ts:27` places `cycleRate` between `Parts` and `at`, not beside `tripInputsOf` (`test-helpers.ts:168`) as review 6 suggested. It works either way; the placement was a suggestion, not part of the defect.
- The "Row-level notes" paragraph under report 7's table keeps the old line numbers (135 to 137, 140, 112, 114). The table itself has the shifted, correct lines, and `mutation-items.sh` checks the table.
- `effects-gather.acceptance.test.ts:12` has its own trip-cycle helper with a move-speed term (`walk / speed`). It predates this diff and is a different formula, so it is not a copy under the checklist. A follow-up could give the shared helper an optional speed and fold it in.
- Carried from review 6: an Abbasid order pasted with `boar` shows the picker option as the raw id (`step-table-model.ts:187` labels only ids in `catalog.nodes`), alongside the issue. The ticket rules out UI changes.
- Carried from review 6: node-keyed inputs (`inputs.trips` keys, `houseBuilderSource`) accept `boar` on Abbasid, consistent with inputs not being per civ.

## Coverage

- Files reviewed: all 19 in `git diff origin/main...HEAD`. These are `effects.ts`, `data.ts`, `data-schema.ts`, `model.ts`, `schema.ts` and `step-options.ts`; `rules/base.json` and `rules/abbasid.json`; the three docs, `openapi.json` and `data/aoe4-build-order/README.md`; and the test files `forbidden-nodes.test.ts`, `gather.test.ts`, `test-helpers.ts`, `abbasid-data.test.ts`, `data.acceptance.test.ts`, `step-options.test.ts` and `simulate-api.acceptance.test.ts`.
- Callers checked: every `nodeAt`, `nodeRefIssue`, `triggerSchema`, `startSchema` and `startVillagersSchema` use in `lib/`, and the consumers of `catalog.nodes` / `finiteNodes` (`step-table.tsx`, `step-table-model.ts`, `cap-test-helpers.ts`). `lib/aoe4-build-order/search/` does not build node refs from the constants.
- REPO.md Review checklist: I applied "Every diff" (build run; the page load was skipped because no UI changed) and "AoE4 build order" (copied-helper rule, now satisfied; engine-rule doc check). No other section's paths are touched.
- Not run: acceptance, browser and Playwright tests, per role.

## Verdict

verdict: APPROVE
tip: 3a69816a7617628734c2b985064f22dc910b3fb7
