# SGS-240 review, pass 6

- Ticket: SGS-240, Refresh the English snapshot to patch 17.1.12388 (Feature, risk high)
- Branch: `sgs-240-snapshot-refresh-17-1`, tip `d738c9853c9e33e684399b314bdfc30c6e6cdeb3`, one commit on `origin/main` `33a08aa`
- Mode: full review (not delta). Scratch: `worktrees/review-sgs-240-snapshot-refresh-17-1`
- Diff: `data/aoe4-build-order/README.md`, `data/aoe4-build-order/aoe4world/english.json`, `lib/aoe4-build-order/data.acceptance.test.ts`, `lib/aoe4-build-order/snapshot-change.test.ts` (new)

## Blocking findings

None.

## Acceptance criteria

1. pass. `english.json` `source` is commit `4152ba70724e8561c919032e6f0d3c5fbbd26c59`, patch `17.1.12388`, and patchSource `https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/`. `data.acceptance.test.ts:37,42` pin the commit and patch exactly with `toBe`. The implementer's record shows `:37` failing on the base file (`e89f01e5`) and `:42` failing on a patch-only break.
2. pass. I ran `NODE_USE_ENV_PROXY=1 node data/aoe4-build-order/check-freshness.mjs` from the scratch at the tip. It printed "Snapshot is fresh: English entries at 4152ba70… match aoe4world/data at 4152ba70…" and exited 0, so upstream HEAD is still `4152ba70`. The implementer's report records the same output. My own round-trip check: the file equals `JSON.stringify(parsed, null, 2) + '\n'` (2-space indent, trailing newline), and the id order in every kind matches the base.
3. pass. I ran my own diff (match by id, deep-equal on each top-level field, plus ids in only one file) over `git show origin/main:…/english.json` and the tip file. It gave exactly the 14 triples the design lists, with no id added or removed and counts of 43/30/69/11. The class deltas: monk-3 lost `land_military` and `find_non_siege_land_military`; arrowslits-2 gained `scar_rogue_exclude`. The implementer's report records the command and the same output.
4. pass. The class-reader test (`snapshot-change.test.ts:64`) first checks the 17.1 preconditions (`:66`, `:67`). It then compares `researchMarkerKind`, `isLandmark`, and `modifiedValue` over every `SUPPORTED_EFFECT_PROPERTIES`, every `producedBy` producer, and ages 1 to 4. It does this in a state where every tech tier id is in `researchedIds`, every overlay `grantedBy` is in `researched` and `buildings`, and every `nearBuilding` has coverage 1. All of these are the engine's exported readers, not copies. In `effects.ts:107-149`, `isGranted` and `conditionWeight` confirm that this state activates every row; `age` and `producer` conditions are covered by the loops. The record has breaks (a) (overlay `productionSpeed` selecting `land_military`, failing at `:69`) and (b) (`researchMarkerKind` on `scar_rogue_exclude`, failing at `:69`), and it shows the test failing at the base on `:66` and `:67`. `git grep` for `.classes` in `lib`, `components` and `pages` finds no class reader beyond those three. `engine-common.ts:68`, `gather.ts:11` and `simulate.ts:383,640` all go through `modifiedValue`.
5. pass. The unread-fields test (`:72`) checks the 36 food / 45 wood precondition (`:75`) and that the stripped data lacks the field (`:81`). It then simulates every `listBuilds()` build on `ENGLISH` and on the stripped data and requires deep-equal results. The record shows the `productionVariations` cost-read break (`simulate.ts:629`) failing at `:85`, and the test failing at the base on `:75`. A time-only read cannot move a result because every English variation's time equals the base `costs.time`, so the cost break covers this "cost or time" criterion. `git grep` finds no reader of `productionVariations`, `weapons` or `description` outside the schema and type declarations.
6. pass. These are SGS-239's tests, unchanged and green in my `npm test` run (`data.test.ts` `snapshotFileSchema` and `unknownCostKeys`). The implementer reports that the refresh printed no `unknown cost key` line (exit 0).
7. pass. My `npm test` at the tip: 109 files passed and 1 skipped; 3544 tests passed and 8 skipped. The skips are the 2 pre-existing `BLOB_LIVE` live-store skips (REPO.md Tooling gaps) and pre-existing `builds.test.ts` skips. The only pre-existing test file edited is `data.acceptance.test.ts`, and the implementer lists all edited and added test files. `npx tsc --noEmit` is clean, and `npm run lint:dup` reports "Found 0 clones".
8. pass. The README table row states patch `17.1.12388`, commit `4152ba70`, and "changes no result the prebuilt builds produce". Step 5 adds the three update targets (table row, the pins in `data.acceptance.test.ts`, and the change list and preconditions in `snapshot-change.test.ts`). Step 4 is unchanged in the diff. `git grep -nE "17\.0\.12182|e89f01e|12182"` finds nothing.
9. pass. No INVARIANTS.md regressions (see below).

## Invariants touched

- A1 (game numbers from versioned data): holds. The snapshot carries patch `17.1.12388` with its notes URL, pinned by the acceptance test. No code literal was added; the diff has no engine code.
- A2 (resources never negative): holds. There is no engine change; the `noneNegative` and `builds.test.ts` floors pass unchanged.
- A3 (determinism): holds. There is no engine change and no randomness or clock. The new tests show that the refresh moves no class-reader value and no prebuilt-build result.
- Site-wide, W and H invariants: no paths touched.

## spec-checklist

- Contracts: there is no field, API or metric name change.
- Scope: nothing out of scope is implemented. No `golang/`, rules, engine or exported-API change. Only the data README is edited among the docs.
- Open questions: none answered with an invented constant. The 36/45 pin comes from the design and the regenerated data.
- Naming: `CLASS_CHANGES`, `UNREAD_FIELDS`, `everyEffectActiveAt` and `classReadings` state their intent.
- A1 to A3: as above.

## Pre-existing test edits

- `data.acceptance.test.ts:37` (`toMatch(/^[0-9a-f]{40}$/)` became `toBe(<sha>)`) and `:42` (`length > 0` became `toBe('17.1.12388')`). The ticket's Scope bullet for this file allows both. No other assertion changed.

## Mutation record check

- I ran `mutation-items.sh` over `origin/main..HEAD`: `at d738c9853c9e33e684399b314bdfc30c6e6cdeb3 c64af7c87050218a`, the same as the hash quoted in `SGS-240-implementer-5.md`. No acceptance-test report exists for this ticket.
- Every one of the 11 items printed has a row, and each row's failing `file:line` is the item's own assertion. For the test items at `:64` and `:72`, the failing lines are their own assertions.
- Claim rows cover:
  - `:64`: the two table rows ("monk-3", "arrowslits-2"), "its class change", and "moves no class reader", once for each of the three readers;
  - `:72`: each of the three unread fields, and "every prebuilt build". The `productionVariations` cost break moves only the 4th build, so the loop must reach it.
- Each claim row fails on an assertion that checks that claim.

## Bot reconciliation

`reviewBot.cli` is empty and `rulesFile` is empty, so this section was skipped.

## Conventions

- `snapshot-change.test.ts` follows its sibling `effects.test.ts:1-20`: vitest imports, 4-space indent, no semicolons, module-level helpers, and `it.each` for rows. It reuses `test-helpers.ts` (`ENGLISH`, `editGameData`, `effectStateOf`, `researchedOf`, `inputsFor`) and adds no new fixtures.
- The `as unknown as` casts for the fields `SnapshotEntry` does not type match `data.acceptance.test.ts:13,55`.
- No three-plus copied test blocks. No trust-boundary input. The comments state facts that hold, and none carries ticket ids or process history.

## Doc claims checked

- README row: "on patch `17.1.12388`, `aoe4world/data` commit `4152ba70`". This matches `english.json` `source`.
- README row: "The refresh to this patch changes no result the prebuilt builds produce". This is backed by three things together:
  - the computed change set (only listed triples changed);
  - the class-reader test (the class changes move no reader);
  - the unread-fields test (the other changed fields have no reader that moves a prebuilt-build result).
- README step 5 addition: the named pins exist at `data.acceptance.test.ts:37,42`, and `CLASS_CHANGES` and its preconditions exist at `snapshot-change.test.ts:12-15,66,67,75`.
- Test comments: "Fields no engine code reads" holds, because `git grep` finds no reader. The `everyEffectActiveAt` and `classReadings` comments match their bodies.

## Review checklist (REPO.md)

- Every diff: `npx next build` passed in the scratch, and every page built. No page or component is touched, so I loaded no page in a dev server. The data change reaches the page only through simulation results, which the unit tests show are unchanged.
- AoE4 build order:
  - No helper, constant or tolerance was copied from another module.
  - No engine rule changed, so `docs/aoe4-build-order.md` stays true.
  - No UI or layout change.

## UI inspection

Not run, because the diff changes no UI (no component, style, markup or page).

## Non-blocking notes

- `snapshot-change.test.ts:68` appends the removed classes at the end of the reverted copy instead of their original positions. Every reader uses `includes` or `some`, so order cannot change a reading. No action needed.
- The class-reader state sets `buildings` for every overlay `grantedBy` (some are technology baseIds) as well as `researched`. This over-grants harmlessly and ensures every overlay row is active.

## Coverage

- Reviewed in full: the four changed files, plus `test-helpers.ts`, `effects.ts`, `markers.ts`, `landmarks.ts` and `data-schema.ts`, and the `.classes` and unread-field readers across `lib`, `components` and `pages`.
- Ran:
  - lint (`tsc --noEmit`, `lint:dup`);
  - `npm test`;
  - `next build`;
  - `check-freshness.mjs` (network, read-only);
  - my own changed-field diff.
- Not run:
  - no acceptance or browser tests (by rule);
  - the `refresh-snapshot.mjs` run itself (it would write the file; the freshness check and round-trip check cover its output);
  - I did not fetch the patch-notes URL (no `curl` allowed). The URL matches the ticket's.
- The REPO.md review checklist has sections for every touched path; none was missing.

## Verdict

verdict: APPROVE
tip: d738c9853c9e33e684399b314bdfc30c6e6cdeb3
