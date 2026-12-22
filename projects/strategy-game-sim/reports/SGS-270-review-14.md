# SGS-270 review 14 (delta: Rework 3, merge of origin/main)

- Branch `sgs-270-golden-age-orchard`, tip 66ba0c09a8f2dfa42d6d2414976960cf43e31129. This is a merge commit with parents 5fd8a63 (the last approved tip) and 7eb3a39 (`origin/main`).
- Delta mode. Baseline: 5fd8a639, which review-11 approved.
  - Most of `git diff 5fd8a639..HEAD` is main's own work (26 files): cost effects, wing gating and research grants, and the README build guidance.
  - The part this ticket owns is the merge resolution. I reviewed it in three ways:
    - with `git show --remerge-diff HEAD`, which shows each of the six conflicts and how it was resolved;
    - by comparing the branch's diff against its old base (`51814b3..5fd8a63`) with its diff against its new base (`origin/main..HEAD`). Only `docs/aoe4-build-order.md` and `lib/aoe4-build-order/data.ts` differ in size, and that comes from the merged prose and doc comments;
    - by reading the five files that merged on their own (`simulate.ts`, `houses.ts`, `effects.ts`, `docs/api/openapi.json`, `lib/aoe4-build-order/README.md`) against main's new code.
- No criterion is tagged `(rework 3)`. The Rework 3 fix is the merge itself, and it landed as a merge commit, with no rebase or force-push.

## Blocking findings

None.

## Merge resolution checked

- `data/aoe4-build-order/rules/abbasid.json`: main's `techEffectOverrides`, `techRequires` and `researchGrants` are kept, followed by the branch's `goldenAge` and `orchardFood`. Each value is unchanged from its side. `techRequires` does not gate `administration-wing`: it gates only the wings' own techs, such as `city-planning` → `administration-wing`. So the Golden Age boost tech can still be researched without a wait.
- `data-schema.ts`: `civRulesFileSchema` holds all five optional fields. `effectOverrideSchema` and both Golden Age schemas are kept.
- `data.ts`:
  - `CivData` has both sides' fields.
  - `buildGameData` calls `checkStartingUnits`, `checkTechRequires`, `checkResearchGrants` and `checkGoldenAge`.
  - Both doc comments list exactly those fields and checks.
- `abbasid-data.test.ts`: both sides' describe blocks are kept. The hand-value count is 28: main's 27 plus `orchardFood`. `goldenAge` has no `value` key, so it adds nothing to the count.
- `simulate.ts:475` and `houses.ts:48`: each pays main's `modifiedCostOf(..., state)` and times the build with this branch's `modifiedConstructionSeconds(...)`. The walk time is still added outside the modifier. `nodeRate` still passes `state: engine`.
- `effects.ts:72`: `classifyTechnology` keeps the `goldenAge.boostedBy` clause. Main's `techEffectOverrides` replaces effects only on `fertile-crescent-2` and `agriculture-3`, so the administration wing still has empty effects and classifies `supported`.
- The docs say what the code does:
  - The loader list names the six `.optional()` fields of the schema.
  - The `EffectState` field list in CivRules seams matches `effects.ts:97-107`.
  - The `rules/abbasid.json` README row names every key of the merged file, and the Abbasid `effects` list is in fact `[]`.
  - The Coverage bullets are true.
  - The `abbasid-dark-age` text "stays below the first Golden Age tier" is true: it counts 4 buildings (capital town center, House of Wisdom, mill, lumber camp) against a first tier of 10.
- Main's new spec files run with `ABBASID_RULES` now. I read them as code and ran neither:
  - `aoe4-abbasid-cost-effects.spec.ts`:
    - It asserts costs paid, which the Golden Age does not change.
    - The Agriculture case compares two runs, each with 3 counted buildings, which is below every tier. The gather bonus would apply to both runs alike in any case.
    - Its opening uses sheep, not berries, so the orchard does not reach it.
  - `aoe4-abbasid-wing-gating.spec.ts` asserts wait kinds and times relative to the economic wing's `completedAt`.
  - Acceptance-test runs both.
- A search of main's added doc lines finds no new sentence that this branch makes untrue: none mentions `NO_CIV_RULES`, `civRules`, the administration wing, `unmodeled`, Golden Age, orchard or build time.

## Acceptance criteria

Delta mode re-checks only the criteria tagged `(rework N)` or `(respec N)`, and there is no `(rework 3)` tag. I re-checked the respec 1 criteria against the merged tree. The unit suite passes at the tip: 4595 passed, 2 skipped (the `BLOB_LIVE` skips that Tooling gaps names).

1. (respec 1) Registration and the inert check on English: pass.
   - `abbasid-data.test.ts:356-358` pins `ABBASID_RULES` for Abbasid and `NO_CIV_RULES` for English.
   - The English deep-equal test in `abbasid-rules.test.ts` is unchanged and passes.
2. Golden Age counting: pass. `golden-age.test.ts` is unchanged by the merge and passes.
3. Second tier and construction: pass (unchanged, passes).
4. The share: pass (unchanged, passes).
5. The House of Wisdom condition: pass (unchanged, passes).
6. The Administration Wing boost: pass. The tests are unchanged and pass, and main's `techRequires` does not gate the wing.
7. (respec 1) The orchard: pass. `abbasid-rules.test.ts` is unchanged and passes.
8. (respec 1) `constructionModifier` in the engine and in `planAutoHouse`: pass. Both call sites still use `modifiedConstructionSeconds` after the merge, and main's `houses.test.ts` additions pass.
9. Hook `state`: pass (unchanged, passes; tsc clean).
10. (respec 1) Schema and load errors: pass. `abbasid-data.test.ts:166-192` sits beside main's blocks, and each item has a failing break in implementer-13.
11. Classification: pass. `effects.ts:72` is kept and main's override rows leave the wing's effects empty.
12. The share through `simulateBuildOrder`: pass (unchanged, passes).
13. Seam-name and numeric-literal tests: pass. `simulate.test.ts` is unchanged and passes.
14. Docs: pass. The sites are listed above, and no sentence says Abbasid has no CivRules or that the Golden Age is not modeled.
15. No INVARIANTS.md regressions: pass (see below).

## Invariants touched

- A1 (game numbers come only from data): holds. The merge adds no literal; every Golden Age and orchard number is still in `rules/abbasid.json`.
- A2 (resources never go negative): holds. Payment goes through main's `modifiedCostOf` before the build starts, and the construction modifier changes only the duration.
- A3 (determinism): holds. Nothing nondeterministic was added.

## Tests and the mutation record

- Pre-existing tests the merge edits: only `abbasid-data.test.ts:73`, whose count went from 27 (main) and 10 (branch) to 28. The ticket's Existing tests paragraph allows it: that count is named as the expected mechanical conflict, and the changed data gives the new value.
- Test files across the whole branch: `git diff origin/main...HEAD` on test paths has the same per-file shape as the branch had against its old base. No test was deleted or weakened.
- `mutation-items.sh check --skip-hash`, with every item of `acceptance/aoe4-abbasid-golden-age.spec.ts` skipped (acceptance-test reports 9 and 12 name that spec as their own), was run over `origin/main` with implementer reports 5, 7, 10 and 13. It printed nothing and exited 0.
- Without `--skip-hash`, the listing's hash is `cf4946784955e2b9` at 66ba0c0, the same as implementer-13's `at` line, so the record is current.
- I read implementer-13's rows for the moved `abbasid-data.test.ts` items, and each failing line is the item's own assertion:
  - `:182` for each schema row;
  - `:192` for each load row;
  - `:357` and `:358` for the registration claims;
  - `:73` for the count.
  The claim rows cover each claim in the test names.

## Lint and build

- `commands.lint`: `npx tsc --noEmit` is clean, and `npm run lint:dup` found 0 clones.
- `npx next build` passed on the merged tree.

## Bot reconciliation

- `REPO.md` has `reviewBot.cli` and `rulesFile` empty, so there was no bot run and there are no bot findings.

## UI inspection

- Not run: the diff changes no UI that renders in a browser.

## Non-blocking notes

- `docs/aoe4-build-order.md:142-145`, the sentence that lists unverified hand values, is incomplete. It came from main, and this branch adds `goldenAge` and `orchardFood` to it.
  - The list omits the Abbasid `techEffectOverrides` rows (`fertile-crescent-2`, `agriculture-3`), as implementer-13 reports.
  - It also omits the Abbasid starting age, resources and villagers. All of these are `unverified: true` in `rules/abbasid.json`.
  - The sentence does not claim to be complete, and it ends with "The rules files are the record of which value is which". Every value it does list is in fact unverified, so the code does not contradict it.
  - The gaps predate this branch: the starting-state gap was already in the tip approved at 5fd8a63, and the `techEffectOverrides` gap came from main's commit 32c978a. This fits a docs backlog item better than this ticket.

## Coverage

- Reviewed:
  - the six conflicted files (full resolution diff);
  - `simulate.ts`, `houses.ts`, `effects.ts`, `construction.ts`, `civ-rules.ts`, `docs/api/openapi.json` and `lib/aoe4-build-order/README.md`, all against `origin/main`;
  - the `docs/aoe4-build-order.md` loader, hand-value, classification, Coverage and CivRules seams sections;
  - the `data/aoe4-build-order/README.md` file table, the `abbasid-dark-age` entry, the overlay sections and main's new "Writing a good build" section;
  - main's two new Abbasid acceptance specs, read only.
- Not run, as the role requires: acceptance and browser tests.
- `REPO.md` Review checklist:
  - Every diff: `next build` passed. No page is touched, so no page was loaded.
  - AoE4 build order: the merge copies no helper, constant or tolerance between modules (jscpd finds 0 clones). The doc sentences are checked above.
  - No other checklist section's paths are touched.
- No LSP tool was available. The callers of `constructionSeconds` and `modifiedConstructionSeconds` were checked by grep and reading: `simulate.ts:475` and `houses.ts:48`.

## Verdict
verdict: APPROVE
tip: 66ba0c09a8f2dfa42d6d2414976960cf43e31129
