# SGS-269 review 11 (delta: Rework 2, merge of origin/main)

Branch `sgs-269-berries-no-boar`, reviewed tip `83332b251f57d3c5cb913003df6beb26dc579db8` (merge of `e9473f4`, the last approved tip, with `origin/main` `32c978a`, which carries SGS-267). Scratch `review-sgs-269-berries-no-boar`.

Scope: only the merge commit, meaning the five conflict resolutions, plus a check that the branch's net change still matches what was approved.

## Method
- `git show --cc HEAD` on the five conflicted files.
- A side-by-side check of both diffs. I sorted the changed lines of `git diff <merge-base> e9473f4` (the approved branch change) and of `git diff 32c978a HEAD` (the branch change as it now sits on main), then compared the two lists. They differ only in the conflict lines below. So no hunk from either side was dropped, and the merge added nothing else.
- I ran the same comparison on test and acceptance paths alone. The only difference is the hand-value count. No branch test was weakened or deleted.

## Conflict resolutions
- `lib/aoe4-build-order/data-schema.ts:113-114`: `civRulesFileSchema` keeps both optional fields, `forbiddenNodes` (branch) and `techEffectOverrides` (main). Holds.
- `lib/aoe4-build-order/data.ts:99-110`: `CivData` keeps `forbiddenNodes` and its comment from the branch, and `techEffectOverrides` plus the `TechEffectOverride` interface from main. The loader's `withTechEffects` (main, auto-merged) and the branch's readers, `schema.ts:238` and `step-options.ts:87`, are all intact. Holds.
- `lib/aoe4-build-order/abbasid-data.test.ts:72`: the count is now 14. The walk counts every object that has a `value` key. At the merge base it was 9. Main added 2 `techEffectOverrides` rows (11). The branch added 2 berry effect rows and `forbiddenNodes` (12 on the branch). 9 + 2 + 3 = 14, and I confirmed `rules/abbasid.json` holds exactly these. The ticket's Existing-tests rule covers this count as a mechanical rebase edit. The test still fails if a hand value is added or removed. Holds.
- `data/aoe4-build-order/README.md:12`: the row now lists the two berry effects (branch), no upgrade targets, `entryAgeOverrides`, `techEffectOverrides` (Fertile Crescent and Agriculture) from main, and `forbiddenNodes` (branch). Main's "an empty `effects` list" wording is correctly replaced, since the branch adds effects. Both the `forbiddenNodes` paragraph (:263) and the `techEffectOverrides` paragraph (:265-272) are kept. The file's keys and contents make every statement true.
- `docs/aoe4-build-order.md:114-120`: the field list names `entryAgeOverrides`, `techEffectOverrides` and `forbiddenNodes`. It says Abbasid has two civ effects and no upgrade targets, and that it fixes the snapshot through `entryAgeOverrides` and `techEffectOverrides`. The `forbiddenNodes` sentence is kept. All of this is true against `rules/abbasid.json`.
- `docs/aoe4-build-order.md:606-607`: the `SUPPORTED_EFFECT_PROPERTIES` sentence lists the branch's `berryCarryCapacity` and main's four cost properties. It matches the set in `lib/aoe4-build-order/effects.ts:5` at the tip.
- A grep of `docs/`, `data/`, `lib/aoe4-build-order/*.md` and `ARCHITECTURE.md` finds no remaining claim that Abbasid has no or empty effects. The one hit, "the administration wing has no effects" (`docs/aoe4-build-order.md:630`), is about a different entry.

## Acceptance criteria
In delta mode, only criteria tagged `(rework N)` or `(respec N)` are re-checked, and Rework 2 adds none. Its single Required fix (merge `origin/main` as a merge commit, resolve, run the tests): **pass**. The tip is a two-parent merge on top of `e9473f4`, with no rebase or force-push. All other criteria passed at `e9473f4` (review 8, acceptance-test 9). The side-by-side check shows the branch change is otherwise unchanged.

## Invariants touched
The delta adds no logic. The schema field union and the type union are additive. The berry effects (gather and carry properties) do not interact with main's cost-effect pass (`modifiedValues` over cost properties) or with the `techEffectOverrides` rows (`woodCost` and `farmGatherRate`). Data invariants still hold: the rules schema test and every hand value's source and unverified flag pass at the tip.

## Linter and tests
- `npx tsc --noEmit`: clean.
- `npm run lint:dup`: 0 clones.
- `npx vitest run lib/aoe4-build-order`: 82 files passed (1 skipped); 3011 tests passed, 2 skipped.

## Bot reconciliation
None: `reviewBot.cli` is empty.

## UI inspection
Not run: the delta changes no UI.

## Mutation record
The delta adds no test item. The only changed assertion is the count, which is a mechanical update the ticket's existing-tests rule allows. Nothing new needs a mutation record, and the earlier record was checked at review 8.

## Blocking findings
none

## Non-blocking notes
none

## Coverage
Reviewed: the merge commit's combined diff on the five conflicted files, the comparison of the full branch change before and after the merge, and the auto-merged `effects.ts`, `data.ts` loader and `rules/abbasid.json` where they bear on the resolutions. Not reviewed: SGS-267's own changes from main, which were reviewed under that ticket.

## Verdict
verdict: APPROVE
tip: 83332b251f57d3c5cb913003df6beb26dc579db8
