# SGS-270 implementer report 13 (Rework 3, rebase)

- Ticket: SGS-270 (Feature, risk high). Abbasid CivRules: Golden Age tiers, the Administration Wing boost, the orchard, and `constructionModifier`.
- Branch: `sgs-270-golden-age-orchard`. One new commit: the merge commit 66ba0c0. Its first parent is 5fd8a63 (`origin/sgs-270-golden-age-orchard`) and its second is 7eb3a39 (`origin/main`). There was no rebase and no force-push, and nothing was pushed.
- Tip: 66ba0c09a8f2dfa42d6d2414976960cf43e31129
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-270-golden-age-orchard
- Checkout call: `checkout.sh task ... sgs-270-golden-age-orchard origin/main` printed `reused ... 5fd8a639ace0abe64073eb5c4694cdb0640b124c`.
  - Pre-call record: tip 5fd8a63, and an empty own-commit list, because the tip already equalled `origin/sgs-270-golden-age-orchard`.
  - The post-call tip equalled the pre-call tip, so no own-commit check was needed (common.md Checkouts, Skips).
- Prerequisites: node 24 via `commands.shellSetup`, which matches `engines`.

## Rework 3 Required fixes

- [x] Merged `origin/main` (7eb3a39) into the branch as a merge commit and resolved the six conflicts. Both sides' fields are kept, the count assertion is recomputed and the stale prose is updated. Build, lint and the unit suite pass. The box is ticked in the ticket.

How each conflict was resolved:
- `data/aoe4-build-order/rules/abbasid.json`: main's `techEffectOverrides`, `techRequires` and `researchGrants` come first, then this branch's `goldenAge` and `orchardFood`. Each value is byte-identical to its side.
- `lib/aoe4-build-order/data-schema.ts`: main's `effectOverrideSchema` and this branch's `goldenAgeTierSchema` and `goldenAgeSchema` are both kept. `civRulesFileSchema` has all five optional fields: main's three, then `goldenAge` and `orchardFood`.
- `lib/aoe4-build-order/data.ts`:
  - `CivData` has both sides' fields, and its doc comment lists both.
  - `checkGoldenAge` sits next to `checkTechRequires` and `checkResearchGrants`, and `buildGameData` calls all three.
  - The `buildGameData` doc comment lists every load rejection.
- `lib/aoe4-build-order/abbasid-data.test.ts`:
  - The hand-value count is 28. Main has 27; `orchardFood` adds one `value` object, and `goldenAge` has no `value` key.
  - Both sides' describe blocks are kept: `goldenAge and orchardFood`, `techRequires and researchGrants`, `techEffectOverrides` and `Abbasid cost technologies`.
- `docs/aoe4-build-order.md`:
  - The loader paragraph lists all six optional overlay fields. Main's `techEffectOverrides`, `techRequires` and `researchGrants` text is kept, and the branch's `goldenAge` and `orchardFood` sentences follow it.
  - The hand-value sentence combines both sides: rows of `techEffectOverrides` carry their own `source`/`unverified`, `goldenAge` carries one pair, and the unverified list names both `military-wing-4` and `goldenAge`/`orchardFood`.
  - Coverage keeps the branch's Golden Age bullet and main's broader "every technology ... and the food, wood, gold and stone cost" bullet. The branch's old "every English technology" wording, which main has made stale, is dropped.
- `data/aoe4-build-order/README.md`:
  - The `rules/abbasid.json` file-table row lists every field. It uses main's "an empty `effects` list" wording, which replaces the branch's stale "no overlay effects".
  - The overlay section keeps main's `techEffectOverrides` and `techRequires`/`researchGrants` paragraphs, followed by the branch's `goldenAge`/`orchardFood` paragraph.
- Files that merged on their own (`simulate.ts`, `houses.ts`, `effects.ts`, `docs/api/openapi.json`, `lib/aoe4-build-order/README.md`): I read each diff against `origin/main`. `startConstruction` and `planAutoHouse` now pay main's `modifiedCostOf` and pass this branch's `modifiedConstructionSeconds`. `classifyTechnology` has only this branch's `goldenAge.boostedBy` clause. No further change was needed.
- A search of `docs/aoe4-build-order.md`, `data/aoe4-build-order/README.md`, `lib/aoe4-build-order/README.md` and `docs/aoe4-build-order-format.md` finds no sentence saying Abbasid has no CivRules, returns `NO_CIV_RULES`, or has no effects, or that the Golden Age is not modeled.

## Files touched (in the merge commit, relative to the first parent's resolution)

- `data/aoe4-build-order/rules/abbasid.json`: both sides' overlay fields.
- `lib/aoe4-build-order/data-schema.ts`: both sides' schemas and fields.
- `lib/aoe4-build-order/data.ts`: both sides' `CivData` fields and load checks, with merged doc comments.
- `lib/aoe4-build-order/abbasid-data.test.ts`: both sides' tests; count 28.
- `docs/aoe4-build-order.md`: merged loader, hand-value and Coverage prose.
- `data/aoe4-build-order/README.md`: merged file-table row and overlay paragraphs.
- Ticket `SGS-270-golden-age-orchard.md`: the Rework 3 box is ticked.

## Tests run

| What | Command | Result |
|---|---|---|
| Full unit suite at 66ba0c0 (before commit, same tree) | `npm test` | 140 files passed, 1 skipped; 4595 tests passed, 2 skipped |
| `abbasid-data.test.ts` alone, in the scratch | `npx vitest run lib/aoe4-build-order/abbasid-data.test.ts` | 62 passed |

- The 2 skipped tests are the `blob-build-store.live.test.ts` skips that REPO.md Tooling gaps lists.
- Main's new unit tests (`research-gate.test.ts`, `simulate-cost-effects.test.ts`) pass with `ABBASID_RULES` registered for Abbasid.
- Invariants encoded (unchanged from earlier passes):
  - Every Abbasid hand value has a source and a verified flag; the count pins the number of them.
  - The schema rejects each malformed `goldenAge`/`orchardFood`.
  - The loader rejects an unknown `boostedBy` or `countClass`.
  - `civRules` registers `ABBASID_RULES` for Abbasid only.
- Acceptance specs: I added or edited none in this pass, so I ran none. Two spec files came in from main, `acceptance/aoe4-abbasid-cost-effects.spec.ts` and `acceptance/aoe4-abbasid-wing-gating.spec.ts`, and they now run with `ABBASID_RULES`. Read as code, their assertions are relative or cost-only. They compare two runs with each other, check costs paid, or check wait kinds, so a Golden Age or orchard change to absolute figures should not affect them. The branch's own `aoe4-abbasid-golden-age.spec.ts` researches only the Administration Wing, which `techRequires` does not gate. Acceptance-test runs the suite, and none of this has been confirmed by a run.

## Pre-existing tests edited

- `lib/aoe4-build-order/abbasid-data.test.ts:gives every hand value a source and a verified flag`: the count changed from 27 (main) / 10 (branch) to 28. Rule: the ticket's Existing tests paragraph says a rebase conflict on this number is mechanical, and a test of the changed behavior takes the new value.

## Doc claims

- `data.ts` `CivData` doc: "starting state, supply, overlay effects, upgrade targets, entry age and effect fixes, tech requirements, research grants, and the Golden Age and orchard of a civ that has them". Each item is a `CivData` field: `entryAgeOverrides`, `techEffectOverrides`, `techRequires`, `researchGrants`, `goldenAge?`, `orchardFood?`.
- `data.ts` `buildGameData` doc: "... `techRequires` rows naming an unknown tech, `researchGrants` rows naming an unknown entry or unit, and a Golden Age whose boostedBy is no technology or whose countClass no entry has". These are `checkTechRequires`, `checkResearchGrants` and `checkGoldenAge`, and `buildGameData` calls all three.
- `docs/aoe4-build-order.md` loader list: "the optional `entryAgeOverrides`, `techEffectOverrides`, `techRequires`, `researchGrants`, `goldenAge` and `orchardFood`". These are the `.optional()` fields of `data-schema.ts:civRulesFileSchema`.
- `docs/aoe4-build-order.md` hand-value sentence:
  - "for an overlay effect row or a `techEffectOverrides` row, as fields of the row itself; and for the Abbasid `goldenAge`, one pair on that object". Shown by `overlayEffectSchema`, `effectOverrideSchema` and `goldenAgeSchema` (`source: text, unverified: z.boolean()`).
  - "the Abbasid `military-wing-4` grant ... and the Abbasid `goldenAge` and `orchardFood` are labeled unverified". These are `unverified: true` in `rules/abbasid.json`.
- `docs/aoe4-build-order.md` Coverage bullet: "the Abbasid Golden Age gather and construction tiers with the Administration Wing boost, and the first mill's orchard". Shown by `abbasid-rules.ts` (`gatherRateModifier`, `constructionModifier`, `onBuildingComplete`).
- `data/aoe4-build-order/README.md` `rules/abbasid.json` row: "an empty `effects` list, no upgrade targets, `entryAgeOverrides`, `techEffectOverrides` (Fertile Crescent and Agriculture), `techRequires`, `researchGrants`, `goldenAge` and `orchardFood`". These are the keys printed by `json.load` on the merged file: startingState, supply, effects, upgradeTargets, entryAgeOverrides, techEffectOverrides, techRequires, researchGrants, goldenAge, orchardFood.
- Merge commit message: "The hand-value count in the Abbasid data test is 28: main's 27 plus `orchardFood`", and "all six optional overlay fields". The `handcount` break fails `:73`, and the schema has 6 optional fields.

## Pinned outputs

None.

## Mutation checks

Built from `at 66ba0c09a8f2dfa42d6d2414976960cf43e31129 cf4946784955e2b9`, the run of `mutation-items.sh <task checkout> origin/main`.

**Rows carried from earlier reports.** Reports 5, 7 and 10 hold the rows for these items, which keep the lines and text they had there:
- `golden-age.test.ts`, `abbasid-rules.test.ts` and `age-up.test.ts`;
- `acceptance/aoe4-abbasid-golden-age.spec.ts`, `acceptance/aoe4-abbasid-documented-api.spec.ts` and `acceptance/aoe4-abbasid-wing-age-up.spec.ts`.

The merge changed none of these files.

**Rows run in this pass.** Every item in `lib/aoe4-build-order/abbasid-data.test.ts`, whose lines moved in the merge, plus one claim row per claim in each `test` item's name.

**How the breaks ran.**
- Scratch: `mutate-SGS-270`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-270 sgs-270-golden-age-orchard sgs-270-golden-age-orchard` at 66ba0c0.
- No state was copied in, because the task checkout's status listing was empty.
- Provisioning: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` through `run.sh <scratch>`. `codegen` is unset.
- Driver: `/tmp/claude-1000/implementer-SGS-270/mut_data.py`. For each break it applied the change, ran `npx vitest run lib/aoe4-build-order/abbasid-data.test.ts --reporter=json` through `run.sh <scratch>`, and printed each failing test with the first `abbasid-data.test.ts` line in its stack. It then ran `git checkout -- <file>` and `git diff --exit-code`, and the diff was clean after every break.
- The scratch was removed with `checkout.sh remove`.

**Tree records.** Taken with `tree-record.sh` on the task checkout before the scratch was created and after it was removed. The status listing was empty both times, and the hash was `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.

Break key (file and change; "alt" marks a rejected alternative written as a working implementation):
- schema-eq: `data-schema.ts` refine `tier.buildings > tiers[i - 1].buildings` changed to `>=` (alt: non-strict ascending)
- schema-norefine: the refine predicate changed to `true`
- schema-int: drop `.int()` on `buildings`
- schema-min1: `buildings` `.min(1)` changed to `.min(0)`
- schema-gather: `gatherRate` `.positive()` changed to `.nonnegative()`
- schema-construction: drop `.positive()` on `constructionRate`
- schema-boost: `boost` `.positive()` changed to `.nonnegative()`
- schema-source: `goldenAgeSchema` `source: text` changed to `text.optional()`
- schema-orchard: `handValue(z.number().min(0))` changed to `handValue(z.number())`
- schema-nogoldenage: remove `goldenAge` from `civRulesFileSchema` (zod strips the key)
- schema-orchard-required: drop `.optional()` on `orchardFood`
- english-orchard: `rules/english.json` gains an `orchardFood` row
- load-anybase: `data.ts:checkGoldenAge` boostedBy check changed to `!byBaseId.has(goldenAge.boostedBy)` (alt: any baseId, not only a technology)
- load-noboosted: boostedBy check changed to `if (false)`
- load-noclass: countClass check changed to `if (false)`
- load-novalue: the boostedBy message drops the quoted value
- handcount: `rules/abbasid.json` `orchardFood` key `value` renamed `amount`
- reg-abbasid: `civ-rules.ts` `['abbasid', NO_CIV_RULES]`
- reg-english: `civ-rules.ts` `['english', ABBASID_RULES]`

| item | break | failing assertion |
|---|---|---|
| lib/aoe4-build-order/abbasid-data.test.ts:73 | handcount | lib/aoe4-build-order/abbasid-data.test.ts:73 |
| lib/aoe4-build-order/abbasid-data.test.ts:166 | english-orchard | lib/aoe4-build-order/abbasid-data.test.ts:167 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:166 absent from the English rules file | english-orchard | lib/aoe4-build-order/abbasid-data.test.ts:167 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:166 which the schema accepts | schema-orchard-required | lib/aoe4-build-order/abbasid-data.test.ts:168 |
| lib/aoe4-build-order/abbasid-data.test.ts:167 | english-orchard | lib/aoe4-build-order/abbasid-data.test.ts:167 |
| lib/aoe4-build-order/abbasid-data.test.ts:168 | schema-orchard-required | lib/aoe4-build-order/abbasid-data.test.ts:168 |
| lib/aoe4-build-order/abbasid-data.test.ts:171 | schema-nogoldenage | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:171 rejected by the rules schema | schema-nogoldenage | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:172 | schema-eq (alt: non-strict ascending) | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:173 | schema-norefine | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:174 | schema-int | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:175 | schema-min1 | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:176 | schema-gather | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:177 | schema-construction | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:178 | schema-boost | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:179 | schema-source | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:180 | schema-orchard | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:182 | schema-eq | lib/aoe4-build-order/abbasid-data.test.ts:182 |
| lib/aoe4-build-order/abbasid-data.test.ts:185 | load-noboosted | lib/aoe4-build-order/abbasid-data.test.ts:192 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:185 make buildGameData throw | load-noboosted | lib/aoe4-build-order/abbasid-data.test.ts:192 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:185 for an unknown %s (boostedBy, countClass) | load-noclass | lib/aoe4-build-order/abbasid-data.test.ts:192 |
| lib/aoe4-build-order/abbasid-data.test.ts:186 | load-anybase (alt: any baseId, not only a technology; fails only the `house` row) | lib/aoe4-build-order/abbasid-data.test.ts:192 |
| lib/aoe4-build-order/abbasid-data.test.ts:187 | load-noboosted | lib/aoe4-build-order/abbasid-data.test.ts:192 |
| lib/aoe4-build-order/abbasid-data.test.ts:188 | load-noclass | lib/aoe4-build-order/abbasid-data.test.ts:192 |
| lib/aoe4-build-order/abbasid-data.test.ts:192 | load-novalue | lib/aoe4-build-order/abbasid-data.test.ts:192 |
| lib/aoe4-build-order/abbasid-data.test.ts:356 | reg-abbasid | lib/aoe4-build-order/abbasid-data.test.ts:357 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:356 the Abbasid rule set for Abbasid | reg-abbasid | lib/aoe4-build-order/abbasid-data.test.ts:357 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:356 the empty rule set for English | reg-english | lib/aoe4-build-order/abbasid-data.test.ts:358 |
| lib/aoe4-build-order/abbasid-data.test.ts:357 | reg-abbasid | lib/aoe4-build-order/abbasid-data.test.ts:357 |

Some breaks also failed other tests:
- schema-orchard-required also failed `:156` (English accepted when `entryAgeOverrides` is absent).
- handcount also failed `:56` (schema pass) and main's `:320` rows, because the file no longer parses.
- schema-norefine failed both tier-order rows.
- schema-nogoldenage failed all eight `goldenAge` rows. The `orchardFood` row still failed, as it should.

## Codegen, build, lint

- codegen: unset in REPO.md.
- build: `link-node-modules.sh . && npx next build` passed on the merged tree.
- lint: `npx tsc --noEmit` is clean, and `npm run lint:dup` found 0 clones.
- `git diff --stat origin/main` names only this ticket's files: the 20 files the branch already changed, and no tool-made changes. The working tree is clean after the commit.
- Acceptance specs I could not run: none. I added or edited no spec in this pass.

## Invariant check

- A1: no game number is written into code. The merged data values are unchanged from their sides.
- A2: payment goes through main's `modifiedCostOf` in `startConstruction` and `planAutoHouse`, and this branch's `constructionModifier` changes only durations.
- A3: nothing nondeterministic was added.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- The stale "no overlay effects" in the README file-table row and "every English technology" in the Coverage bullet. Main's wording replaces both in the merge.

## Out-of-scope findings

- `docs/aoe4-build-order.md` hand-value sentence, main's wording, kept as is in the merge: the unverified list does not name the Abbasid `techEffectOverrides` rows. Both rows (`fertile-crescent-2`, `agriculture-3`) are `unverified: true` in `data/aoe4-build-order/rules/abbasid.json`. The sentence's closing "The rules files are the record of which value is which" softens this, but the list is incomplete. It came from main's cost-effects commit 32c978a.

## Verdict
verdict: needs_review
tip: 66ba0c09a8f2dfa42d6d2414976960cf43e31129
