# SGS-258 ticket report (1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-258-abbasid-data.md`

## Summary

"Add Abbasid game data, the civ ids, and a per-civ snapshot refresh and freshness check". Type Feature, Milestone M18, component aoe4-build-order, Risk standard, no dependencies, about 150 lines of business logic plus tests, docs and the generated `abbasid.json`. Branch: `sgs-258-abbasid-data`.

Scope:
- `CivId` widened, with `CIV_IDS`, `DEFAULT_CIV`, `CIV_NAMES` and `isCivId` in `model.ts`.
- `CIV_CODES` and `filterCiv` replace `CIV` and `filterEnglish` in `snapshot-source.mjs`.
- `refreshSnapshot(args, fetchImpl, outDir)` writes every civ's file at one commit and patch. It runs every check first, so it writes all files or none. It also refuses a civ with no entries.
- `checkFreshness` runs over every civ and exits with the worst code (unreachable, then stale, then fresh).
- Optional `entryAgeOverrides` in the schema, `CivData` and `buildGameData`, applied to copies of the entries in both indexes.
- New `abbasid.json` (one refresh run at commit 4152ba7, patch 17.1.12388) and `rules/abbasid.json`.
- `CIV_FILES` and `CIV_RULES` Abbasid rows (`NO_CIV_RULES`), and `ABBASID` in `test-helpers.ts`.
- Workflow step rename, data README and `docs/aoe4-build-order.md` Data sources and CivRules seams.
- Existing tests the change touches are listed in Scope by rule.

Criteria cover M18.1, the model and loader part of M18.2, and the data part of M18.5. There are 13 criteria. Docs and the workflow step name are review-checked; everything else is proven by a test.

Diagrams: none. The ticket is a single-component change outside any control loop, so it carries the one-line "no diagram required" sentence.

Open questions: none.

Overlap with existing tickets: none. TASK-GRAPH has no open sibling touching these files, so the lint raised no `sibling-overlap`.

## Decisions and deviations worth knowing

- **Freshness message names the civ by `CivId`, not `CIV_NAMES`.** The plan (design question 4) said to name the civ by `CIV_NAMES`. The `.mjs` scripts run as plain `node` in the workflow and cannot import `model.ts`. For the same reason a unit test pins that `CIV_CODES` keys equal `CIV_IDS`.
- **`entryAgeOverrides` applies to every entry of the baseId.** The design says `Record<baseId, ...>` and does not say what happens with several tiers. `house-of-wisdom` has one tier, so nothing observable changes today.
- **A civ with "0 entries upstream" means none across the four kinds combined.** The design text does not say whether it is per kind.
- **`upgradeTargets: {}` for Abbasid** follows the design. `classifyTech` already rejects an upgrade without a target as `unsupported-tech`, so Abbasid upgrades are unmodeled until M19. The English-only test "every upgrade has a target" stays English-only.
- **On merge** sets a REPO.md CI-behavior update. That sentence says the workflow "compares the English AoE4 snapshot".
- **Intro sentences left for a later ticket.** `docs/aoe4-build-order.md` lines 13 and 17 ("English is the only civilization") stay true until the catalog and routes pick data by civ. The ticket leaves them to the server ticket (outline B) and says so.
- **Test-pin impact found by search:**
  - The `model.ts` value-export list pin in `data.acceptance.test.ts` gains four exports.
  - `check-freshness.test.ts` and `refresh-snapshot.test.ts` call the old signatures.
  - The `civ-rules.ts` export pin in `simulate.test.ts` is unaffected.

## Observations for later tickets and the manager

- **Outline E:** `simulate.ts` advances the age when `entry.age === state.age && isLandmark(entry)`. With `house-of-wisdom` overridden to age 1, it advances the age if `isLandmark` matches it. Outline E's criterion "the age stays 1" depends on that class check not matching. Whoever writes E should read `landmarks.ts` against the Abbasid snapshot.
- **PROJECT.md:** its Out of scope line ("AoE4 civilizations other than English") and the Purpose note "English only at first" become untrue once M18 lands. Those are manager-owned.

## Checks run

- `ticket-lint.py --graph ... --spec <code repo> origin/main <ticket>` exits 0 with no warnings.
- Initial lint errors, fixed:
  - The Invariants field needed the section name.
  - Two bare paths needed their full paths.
- Search criteria: none are written. The unit and acceptance test search and the docs and comment search are listed in Scope.
- No scratch checkout was made. I read all code via `git show origin/main:...`.
- I could not fetch upstream, so the Abbasid entry facts (tag `ab`, baseIds, `house-of-wisdom-2` age 2) come from the plan's check and are listed under Unverified assumptions.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-258-abbasid-data.md
risk: standard
questions: 0
