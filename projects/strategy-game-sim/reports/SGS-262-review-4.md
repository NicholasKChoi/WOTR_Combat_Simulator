# SGS-262 review (4)

- Branch `sgs-262-abbasid-dark-age-build`, tip `a2eb9e3638cfede1c45c9c9d72fdfb0877341d40`, base `origin/main` 910a280d (merge base). First review, full diff (`git diff origin/main...HEAD`, 16 files, one commit).
- Scratch: `worktrees/review-sgs-262-abbasid-dark-age-build`.

## Blocking findings

None.

## Acceptance criteria

1. pass: the fixture is last in `BUILDS` (`builds.ts:14`), `civ: "abbasid"`, and holds villager production at `capital-town-center`, `house-of-wisdom` with trigger `time` 0, a `house`, a `mill` whose `then` is `berry`, a wood rally and a lumber camp, plus a `source` and `start.rally`. It has no research step and only non-negative integers. Pinned by `builds.test.ts:195-218`. Registering it first fails `:197`/`:67`, and moving an English build fails `:66`/`:199` (the implementer's mutation rows).
2. pass: `builds.test.ts:58` validates each build on `buildOrderCatalog(dataForCiv(build.civ))`. `:221` asserts the English catalog rejects the fixture with `unknown-id`, both as written and recast as an English order naming `house-of-wisdom`, and that it is valid on Abbasid data. The round trip at `:48` now compares `civ`, and `:229` checks that the first line is `civ: abbasid`.
3. pass: `builds.test.ts:233`. My probe on Abbasid data at 150 s: every step started (House of Wisdom, house and mill at 0 s, rally at 80 s, lumber camp at 105 s), none waiting, no warnings. The House of Wisdom completed at 27.5 s.
4. pass: `builds.test.ts:247-248` checks `ages` equals `[{ age: 1, reachedAt: 0 }]` and that there are no `age-up` markers. The probe agreed. The rejected alternative (`LANDMARK_CLASS` also matches `^landmark$`) fails `:247` in the implementer's record.
5. pass: `builds.test.ts:260-271` covers the `byId` and `byBaseId` entries. Existence and the `landmark` class are asserted first, then age 1 and `isLandmark` false, each with its own message, and `catalog.landmarks` lacks `house-of-wisdom`. I checked the snapshot: `house-of-wisdom-2` has age 2 and class `landmark` but no `ageN_landmarkN` class, and `rules/abbasid.json:67` sets the override.
6. pass: `test-helpers.test.ts:5-12` covers the helper. Every every-build loop the Scope rule covers now takes `dataForCiv(build.civ)`. I grepped every `listBuilds()` use under `lib/`, `components/` and `acceptance/` and found no every-build loop the diff missed: the remaining uses pick by index or name, `parse-text.test.ts:793` already filters to English, and `simulate-wait-details.test.ts:316/337` go through the edited `simulateBuild` helper.
7. pass: `simulate-api.acceptance.test.ts:30-40` loops every build, so the Abbasid fixture gets a 200 whose body equals `simulateBuildOrder(build, dataForCiv(build.civ), ...)`, and a 200 with `autoHouses: false`. The probe with `autoHouses: false` also had every step started and no warning.
8. pass: the long-horizon `describe.each` iterates `englishBuilds()` with its assertions unchanged (`builds.test.ts:71-117`, diff-checked). `:65` first asserts that set is exactly the four English names. In `simulate-series.test.ts`, `:325` guards the English-only production-buildings table. `PRODUCTION_FLOORS` has only the four English rows (`:251-253`). `acceptance/aoe4-simulate-api-prebuilt-farms.spec.ts` imports the four English files by name, so it is unaffected.
9. pass on the record, with the specs not run (review runs no acceptance specs): the implementer report lists all six looping specs run alone and passing, including the Abbasid loop row in `aoe4-build-order-from.spec.ts`. The diff edits no spec.
10. pass: `docs/aoe4-build-order-ui.md:256-272` and `data/aoe4-build-order/README.md:76-88, 206-217` are scoped to English builds, give the Abbasid bar by rule, and list five builds. The README entry says no guide was transcribed and names the hand-written values. Neither doc quotes a measured time or count: "10-villager" and "single house" are fixture inputs.
11. pass: see Invariants.

## Invariants and checklist

- A1 holds: only data (the fixture) and tests change, with no literal in simulation code. The fixture's numbers are build inputs.
- A2 holds: no spending code changes, and the 150 s run has no waiting step.
- A3 holds: no engine change. The fixture runs deterministically: two probe horizons, 150 s and 600 s, gave the same step timings.
- spec-checklist: the Contracts names (`dataForCiv`, `CIV_IDS`, `ABBASID`, `civ:` line) match the ticket and the design. Scope: nothing out of scope, no `golang/`, no engine, schema, route or page change, and no open question. Naming is fine. S1-S3, W1-W2 and H1-H3 are not touched.
- Pre-existing test edits: each is covered by the ticket Scope, which names each file, the long-horizon English-only rule and the `civ === 'english'` change. The only assertion change is `expect(build.civ).toBe('english')` to `expect(CIV_IDS).toContain(build.civ)`, which the ticket names.
- Mutation record: `mutation-items.sh check` over `origin/main` with `SGS-262-implementer-3.md` printed nothing (exit 0), so every item has a row and the hash is current (`399cb73792c41818`). I read the claim rows against the test names (for example `:241` completes, within 150 s, age unchanged, no marker; `:211` source, rally, no research, integers, non-negative). Each failing line is the item's own assertion, and each break is one production code or data could make. The `snapshot-change.test.ts:85` break (age-up gated on `description`) touches an `UNREAD_FIELDS` member, so it is a real failure.
- Doc claims: I checked each entry in the implementer's list against the code. The README statement that the snapshot gives the House of Wisdom "age 2 but no `age2_landmark1` class" matches `aoe4world/abbasid.json`. The step description matches `abbasid-dark-age.json`. "From the 10th villager" follows the existing README phrasing ("from the 7th villager", `README.md:179`). The three `production-floors.ts` comments match the four English rows.

## Linter

`npx tsc --noEmit && npm run lint:dup`: clean, 0 clones over 252 files. There is no ESLint config (REPO.md Tooling gaps).

## Bot reconciliation

There is no `reviewBot.cli` or `rulesFile`, so nothing to reconcile.

## Other checks run

- I ran the 10 touched unit test files with vitest: 708 passed.
- `npx next build` passes. `/apps/aoe4-build-order` is SSG with the new build in its static props.
- I wrote a throwaway probe test in the scratch, deleted it before the build, and never committed it. It ran the fixture on Abbasid data at 150 s and 600 s and with `autoHouses` off, and on English data. On English data the House of Wisdom step waits and a `step-stuck` warning fires, which confirms that the English rejection checks can fail.
- UI inspection did not run: the diff changes no component, style, markup or layout. The only page-visible effect is one more option in the prebuilt select, and the implementer's single-file runs of the looping acceptance specs cover that.

## Non-blocking notes

- `docs/aoe4-build-order-ui.md:263`: the ticket calls the "Each build named with `1TC`..." sentence English-only. It was left as is, and it is still literally true because only English builds carry `1TC` in their name (`builds.test.ts:65` pins the English names).
- `lib/aoe4-build-order/README.md:136`, not touched by the diff, says `production-floors.ts` holds "the production floor checks for the prebuilt orders". It now applies only to the English prebuilt orders. This is a candidate for a docs follow-up and not made false by a line this diff adds.
- `test-helpers.ts:80` `ABBASID_DARK_AGE_ORDER` (from an earlier ticket) is named "Abbasid Dark Age opening", the same name as the shipped fixture, but has different steps. Two orders with one name could confuse a later reader. Consider renaming it or deriving it from the fixture in a follow-up.
- Style nits:
  - `builds.test.ts:7` adds a second `import type ... from './model'` line beside the existing one.
  - `test-helpers.ts:7` places `CivId` out of alphabetical order in its import list.

## Coverage

- Reviewed all 16 changed files: README, fixture, UI doc, `builds.ts`, `production-floors.ts`, `test-helpers.ts`, the new `test-helpers.test.ts`, and the eight edited test files.
- Read the snapshot and overlay entries for `house-of-wisdom`, `landmarks.ts`, and the acceptance spec and helper uses of `listBuilds()`.
- REPO.md Review checklist: I followed "Every diff" and "AoE4 build order". No helper is copied: `dataForCiv` sits beside `ENGLISH` and `ABBASID`, and `numbersIn` exists nowhere else in `lib/aoe4-build-order`. The "load each touched page" step was replaced by the build plus the implementer's spec runs, since no page code changed.
- `REVIEW.md` does not exist. LESSONS.md's one entry is scoped to `acceptance/**`, which the diff does not touch.

## Verdict

verdict: APPROVE
tip: a2eb9e3638cfede1c45c9c9d72fdfb0877341d40
