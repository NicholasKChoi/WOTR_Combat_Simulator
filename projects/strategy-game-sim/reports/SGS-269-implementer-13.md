# SGS-269 implementer 13 (Rework 3, rebase kind)

Ticket SGS-269, branch `sgs-269-berries-no-boar`, tip `a8575d8b67080684bfc903c834c0064e9e2ff10c`, checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-269-berries-no-boar`.

`checkout.sh task` reused the checkout at 83332b2, and the tip did not change, so the own-commit check did not apply. I ran `git merge origin/main` (40ad40b, which includes SGS-268) and made one merge commit. Its parents are 83332b2 (`origin/sgs-269-berries-no-boar`) and 40ad40b, and its author is `choinickolas@gmail.com`. I did not rebase or force-push. I ticked the Rework 3 box in the ticket.

## Conflicts resolved (both sides kept)
- `lib/aoe4-build-order/data.ts`: the `CivData` doc comment now reads "The hand-entered rules of one civ: starting state, supply, overlay effects, upgrade targets, entry age fixes, forbidden nodes, tech requirements and research grants (Data sources)." The fields match: `forbiddenNodes`, `techEffectOverrides`, `techRequires` and `researchGrants` are all optional fields (see `lib/aoe4-build-order/data.ts:CivData`).
- `lib/aoe4-build-order/abbasid-data.test.ts`, "gives every hand value a source and a verified flag": the count is now 30. Main has 27, and this branch adds 3 (two berry effect rows and `forbiddenNodes`). The test passes with 30.
- `data/aoe4-build-order/README.md`: the `rules/abbasid.json` row now reads "two civ overlay effects (the berry gather rate and carry capacity bonuses), no upgrade targets, `entryAgeOverrides`, `techEffectOverrides` (Fertile Crescent and Agriculture), `forbiddenNodes`, `techRequires` and `researchGrants`". Main's version said "an empty `effects` list", which is untrue on this branch, so I dropped it. The file's keys are `startingState, supply, effects, forbiddenNodes, upgradeTargets, entryAgeOverrides, techEffectOverrides, techRequires, researchGrants`.
- `docs/aoe4-build-order.md`, overlay paragraph: the optional-field list is now "`entryAgeOverrides`, `techEffectOverrides`, `forbiddenNodes`, `techRequires` and `researchGrants`". The branch's sentences on Abbasid's two civ effects and on `forbiddenNodes` are kept.
- These files merged without conflicts: `rules/abbasid.json`, `data-schema.ts`, `model.ts`, `docs/aoe4-build-order-format.md` and `docs/api/openapi.json`. A grep of the docs, the data README and the lib found no remaining claim that the Abbasid data has no effects.

## Wing gate check
- The branch's tests and its spec `acceptance/aoe4-abbasid-no-boar-api.spec.ts` research no techs, so the wing gate cannot affect them.
- The Abbasid default start puts no villagers on berries (`sheep: 6`, `berry: 0`), and main's Abbasid specs pin no berry or boar values (grep). So the berry bonus does not move what they assert. I did not run those specs; the suite belongs to acceptance-test.

## Verification
- Lint: `npx tsc --noEmit` passed and `npm run lint:dup` found 0 clones.
- Unit: `npm test` passed: 139 test files passed and 1 skipped, 4600 tests passed and 2 skipped. The skips are the known `blob-build-store.live` skips listed under Tooling gaps.
- Build: `npx next build` passed.
- Acceptance: `acceptance/aoe4-abbasid-no-boar-api.spec.ts` passed 15/15 after the merge. I did not edit it. The command was `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm run acceptance -- acceptance/aoe4-abbasid-no-boar-api.spec.ts`.
- Codegen is not set for this repo.
- `git diff --stat origin/main` shows only the ticket's files.

## Pre-existing tests edited
- `lib/aoe4-build-order/abbasid-data.test.ts`, "gives every hand value a source and a verified flag": the count is now 30. The ticket's Existing tests section names this count and calls a rebase conflict on it mechanical.

## Mutation checks
`mutation-items.sh` line at the final tip: `at a8575d8b67080684bfc903c834c0064e9e2ff10c 8ea44332944a5085`.

This table covers two sets of items: the `abbasid-data.test.ts` items, whose line or text this merge moved, and the `acceptance/aoe4-abbasid-no-boar-api.spec.ts` items. That spec came from acceptance-test, and acceptance-test-9 checked it in its own table format. The production code and test text of every `forbidden-nodes.test.ts`, `step-options.test.ts` and `simulate-api.acceptance.test.ts` item are unchanged, and their lines match those in the SGS-269-implementer-7.md table. That table still covers them, and `mutation-items.sh check` accepts its rows.

I ran every break in the scratch `mutate-SGS-269`, created with `checkout.sh scratch ... mutate-SGS-269 sgs-269-berries-no-boar sgs-269-berries-no-boar` at a8575d8. The task checkout had nothing uncommitted, so I copied nothing in. I provisioned the scratch through `run.sh` with `bash .../bin/link-node-modules.sh . && npm run acceptance:setup`.
- Each spec break ran as one `run.sh` command: `<acceptanceSetup> && npm run acceptance -- acceptance/aoe4-abbasid-no-boar-api.spec.ts`.
- Each unit break ran as `npx vitest run lib/aoe4-build-order/abbasid-data.test.ts`.
- After each break I ran `git checkout -- <file>`, then `git diff --exit-code`, which came back clean every time.

`tree-record.sh` on the task checkout gave the same result before I created the scratch and after I removed it: an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two records match. Under A1 to A6 every one of the six Abbasid position rows failed on the listed line.

Breaks (file: change):
- A1 `schema.ts` `buildOrderCatalog`: `forbiddenNodes: []`, so no civ forbids a node.
- A2 `schema.ts` `startVillagersSchema`: reports each problem twice.
- A3 `schema.ts` `nodeAt`: the code `unavailable-node` becomes `unknown-id`.
- A4 `schema.ts` `nodeAt`: the message drops `CIV_NAMES[catalog.civ]`.
- A5 `schema.ts` `nodeAt`: the message says "that node" instead of the node.
- A6 `schema.ts` `buildOrderCatalog`: `forbiddenNodes: ['boar']` for every civ.
- A7 `schema.ts` `startVillagersSchema`: forbids at `count >= 0`. This is the rejected alternative, where a count of 0 is also forbidden.
- A8 `schema.ts` `nodeAmounts` keyedRecord: also rejects a forbidden node. This is the rejected alternative, where inputs are checked per civ.
- A9 `schema.ts` `nodeAt`: the forbidden check runs on the part before `#`, ahead of `nodeRefIssue`. This is the rejected alternative, where forbidden wins over malformed.
- A10 `schema.ts` `startSchema`: `start.rally` is not validated.
- A11 `schema.ts` `nodeAt`: the suggestion choices drop `boar` for every civ.
- A12 `schema.ts` `nodeAt`: the suggestion choices come from `NODE_REFS`/`FINITE_NODE_REFS` and not from the catalog. This is the rejected alternative, which is the base behavior.
- A13 `schema.ts` `nodeAt`: no suggestion is given.
- B1 `schema.ts` `nodeRefIssue`: `boar` may have a numbered deposit like gold.
- D1 `rules/abbasid.json`: the `forbiddenNodes` block is removed.
- D2 `rules/abbasid.json`: the berry rate goes from 1.25 to 1.
- D3 `rules/abbasid.json`: the berry carry goes from +3 to +2.
- D4 `rules/abbasid.json`: `upgradeTargets` gains `early-men-at-arms`.

| item | break | alternative substituted (stated choices) | failing assertion |
|---|---|---|---|
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:31 | A1 | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:31 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:33 | A2 (villagers row) | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:33 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:34 | A3 | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:34 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:35 | A4 | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:35 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:36 | A5 | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:36 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:41 | A6 (all six English rows) | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:41 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:44 | A7 | count 0 forbidden | acceptance/aoe4-abbasid-no-boar-api.spec.ts:47 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:44 "accepts an Abbasid boar count of 0" | A7 | count 0 forbidden | acceptance/aoe4-abbasid-no-boar-api.spec.ts:47 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:44 "and a boar node amount" | A8 | inputs checked per civ | acceptance/aoe4-abbasid-no-boar-api.spec.ts:47 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:47 | A7 | count 0 forbidden | acceptance/aoe4-abbasid-no-boar-api.spec.ts:47 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:50 | A9 | forbidden wins over malformed | acceptance/aoe4-abbasid-no-boar-api.spec.ts:53 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:50 "keeps the invalid issue" | A9 | forbidden wins over malformed | acceptance/aoe4-abbasid-no-boar-api.spec.ts:53 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:50 "for a malformed boar reference" | B1 | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:53 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:50 "on Abbasid" | A9 (fires only where the civ forbids `boar`; English's empty list would still give `invalid`) | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:53 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:52 | A10 (malformed rally unvalidated, answers 500) | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:52 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:53 | A9 | forbidden wins over malformed | acceptance/aoe4-abbasid-no-boar-api.spec.ts:53 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:56 | A12 | suggestions from the unfiltered constants | acceptance/aoe4-abbasid-no-boar-api.spec.ts:63 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:56 "suggests boar for a near-miss" | A13 | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:62 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:56 "on English" | A11 | boar dropped for every civ | acceptance/aoe4-abbasid-no-boar-api.spec.ts:62 |
| claim acceptance/aoe4-abbasid-no-boar-api.spec.ts:56 "and not on Abbasid" | A12 | suggestions from the unfiltered constants | acceptance/aoe4-abbasid-no-boar-api.spec.ts:63 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:59 | A10 (near-miss rally unvalidated, answers 500) | | acceptance/aoe4-abbasid-no-boar-api.spec.ts:59 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:62 | A11 | boar dropped for every civ | acceptance/aoe4-abbasid-no-boar-api.spec.ts:62 |
| acceptance/aoe4-abbasid-no-boar-api.spec.ts:63 | A12 | suggestions from the unfiltered constants | acceptance/aoe4-abbasid-no-boar-api.spec.ts:63 |
| lib/aoe4-build-order/abbasid-data.test.ts:72 | D1 (count 29) | | lib/aoe4-build-order/abbasid-data.test.ts:72 |
| lib/aoe4-build-order/abbasid-data.test.ts:89 | D2 | | lib/aoe4-build-order/abbasid-data.test.ts:90 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:89 "the two berry bonuses" | D3 | | lib/aoe4-build-order/abbasid-data.test.ts:90 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:89 "no upgrade targets" | D4 | | lib/aoe4-build-order/abbasid-data.test.ts:94 |
| lib/aoe4-build-order/abbasid-data.test.ts:90 | D2 | | lib/aoe4-build-order/abbasid-data.test.ts:90 |

## Invariant check
A1, A2 and A3 are upheld. The merge changes no engine code on the branch side, and the full unit suite passes.

## Unverified assumptions added
none

## Out-of-scope findings
none

## Verdict
verdict: needs_review
tip: a8575d8b67080684bfc903c834c0064e9e2ff10c
