# SGS-266 review 10

- Ticket: SGS-266 (Feature, risk high), branch `sgs-266-wing-age-up`, tip `bbf0acce9a221352cc73a993318426a063a685a8`, base `origin/main` (af59624). One commit.
- Mode: full review (first review of this ticket). Scratch `review-sgs-266-wing-age-up`.
- Implementer report read: `SGS-266-implementer-9.md`. No acceptance-test report of this ticket exists.

## Blocking findings

1. `lib/aoe4-build-order/effects.ts:48` - contract (text) - The new doc comment on `isAgeUpTech` reads "Whether an entry is a technology whose completion advances the age: one with the whole class `age_up_upgrade` (Model rules)." The code does not make that true. `isAgeUpTech` holds for `economic-wing-4` and the other tier-4 wing entries, and `research.ts:24` never advances the age when they complete (`state.age < LAST_AGE`). It also holds for a picked entry below the current age, which advances nothing (`entry.age === state.age`). The implementer's Doc claims list says this comment narrows the rule. Why it matters: a reader of the predicate learns that every entry it matches advances the age on completion. The next M19 tickets (wing gating, grants) build on this predicate. Direction: replace the comment with exactly this text:
   `/** Whether an entry is an age-up technology: a technology with the whole class \`age_up_upgrade\`, whose completion can advance the age (Model rules). */`
   Facts kept: it is a technology; the match is on the whole class `age_up_upgrade`; completion and advancing the age (now "can", which is the fix); the `(Model rules)` pointer.

## Acceptance criteria

1. pass. `isAgeUpTech` holds for the 16 Abbasid wing entries only: `effects.test.ts:136-138`, which fails under the tier-1-only and substring breaks. It is false for an upgrade carrying the class (`effects.test.ts:141`) and for every English tech, the `scar_*_age_upgrade` ones included (`effects.test.ts:146-149`, which fails under the substring and `/age.*upgrade/` breaks). `ageUpTechs` is exactly the sorted wing baseIds, also on data in reverse order, and `[]` for English (`schema.test.ts:176-181`).
2. pass. Classifying a fixture with the class gives the same result as the fixture without it, for hitpoints, no effects and unknown (`effects.test.ts:103`). Every wing is in `catalog.techs` and none is in `rejectedTechs` (`schema.test.ts:163`). Research of a wing has no issue (`schema.test.ts:171`). `tsc --noEmit` is clean with the code removed from the types.
3. pass. `age-up.test.ts:59`: `ages` and the Feudal marker are at the completion instant (100), and the archery range starts then (armed 0, started 100). The record shows a failing break for "advance at payment" and for relaxing the build-age gate.
4. pass. Feudal tier 1800 and Castle advance (`age-up.test.ts:84`); tier 4 at 3600 with no fifth age (`:94`). The order check (`:72`) sees `researchedIds`, `researched` and the research marker set, and the step not completed, inside `onAgeAdvance`; each reorder break fails it.
5. pass. `age-up.test.ts:102` edits the data with `editGameData` to drop `economic-wing-2`. The research completes at 200 with its marker, and `ages` gains nothing. It fails when the `entry.age === state.age` guard is dropped.
6. pass. `age-up.test.ts:50`: the call throws and leaves age, `ages`, markers and hook calls untouched. It fails when the guard is removed or moved after recording.
7. pass. New test `simulate-construction.test.ts:211`: `onAgeAdvance` sees the landmark step not completed, and it is completed by the next step's start. The pre-existing "build hooks" and "ages" tests are unedited, and the implementer's extra breaks fail them (advance before `onBuildingComplete`, guard swapped, age guard dropped). I read `simulate.ts:476-490`: same position, same guard.
8. pass. `age-up.test.ts:119`: steps run [0,100] then [100,200], are paid 600 then 1800, and the age goes 1, 2, 3. `age-up.test.ts:133`: one `invalid` issue, on step 1 only.
9. pass. `wait-detail.test.ts:145` has 9 rows: the wing in research, a queued wing, a wing of another age, a non-age-up tech, an age that is not next, completes-first both ways, and ties both ways. `:148` checks the text `Feudal Age (Economic Wing)`. The record's breaks cover each row: only buildings searched, only techs searched, later one taken, higher baseId taken, and each filter dropped. My engine probe gave the same end to end: a real Abbasid run with an archery range after `research economic-wing` reports `waitDetails` `{ kind: 'age', age: 2, landmark: { baseId: 'economic-wing', name: 'Economic Wing' } }` for 100 s.
10. pass. `step-annotations.test.ts:76-82` table covers: research in the list is `age-up`, the same step with `[]` is `research`, a tech not in the list is `research`, and a landmark build is `age-up`. `:183` checks the same through `buildAnnotations`. UI inspection confirms what renders (below).
11. pass. `age-up.test.ts:139` table: a `hitpoints` `tech-effect-ignored` note for the economic, military and culture wings, and `tech-effect-unmodeled` for administration, all `debug`.
12. pass. No pre-existing English test has an edited expected value. The diff's test edits are only those the ticket names, and `simulate.test.ts` and the golden or search tests are untouched. 8 touched test files run here: 791 passed. The implementer's full suite: 4458 passed, plus the 2 accepted `BLOB_LIVE` skips.
13. pass. `info.version` is 2.13.0, and the enum and its description no longer list the code. `abbasidWing` request and 200 examples were added. The `200` example shows `ages` Feudal at 250.6, a Feudal `age-up` marker, and the archery range waiting with `landmark` Economic Wing, so the summary is true. Two things I did not run: that the examples validate, and that a live post returns the 200 body. Both rest on the implementer's run of `aoe4-simulate-api-contract.spec.ts` (80 passed, including the abbasidWing example test). All four version-pin specs now assert 2.13.0.
14. pass (by reading plus the implementer's runs). `aoe4-abbasid-documented-api.spec.ts:41` loops every wing for 200 and `SimulationResult` validation. `aoe4-abbasid-api.spec.ts:31` completes a Dark Age wing and asserts the Feudal `ages` entry and the `age-up` marker. The implementer ran both: 7 and 2 passed.
15. pass. `unmodeled-age-up` appears nowhere in docs, data, lib, components or pages (search). It remains only in the acceptance spec that asserts its absence. I checked every listed site:
    - intro and the model rule;
    - the "Ages and landmarks" wing paragraph (`docs/aoe4-build-order.md:326-332`): the advance follows the landmark's rule, the order is record, marker, advance, `onAgeAdvance`, complete, and a last-age wing advances nothing, with no gating claim;
    - the classify list, renumbered 1-5, and the wing notes sentence;
    - the supported list and the CivRules sentence;
    - in the format doc, the issue row (removed), the markers bullet, the `age` wait row and the `waitDetails` clause;
    - the UI doc step-kind sentence;
    - the data README Abbasid entry;
    - ARCHITECTURE and the lib README import lists, plus the `age-up.ts` bullet;
    - the OpenAPI `tech`, `landmark`, branch and `StepWaitEntry.detail` descriptions.
16. pass. No invariant regressions (below).

## Invariants touched

- A1 (game numbers from data): holds. Wing costs and times come from the snapshot. `LAST_AGE` is derived from `AGE_NAMES` (`model.ts:199`, keys 2-4), not a literal.
- A2 (resources never negative): holds. Research payment is unchanged: `canAffordHeld` runs before `payCost` (`research.ts:61-70`).
- A3 (same input, same timings): holds. `advanceAge` is deterministic. `nextLandmark` reads `state.instances` (a Map, so insertion order) with an explicit time-then-baseId tie-break. On the English landmark path, `ruleContext(state)` is now built before the advance instead of after it. It holds only `data`, `inputs` and `time`, and the advance changes none of them, so the hook gets the same context.
- S3: no new input or loop. The `state.age < LAST_AGE` guard keeps a tier-4 wing from reaching the throw.

## Mutation record and tests

- `mutation-items.sh check <task checkout> origin/main SGS-266-implementer-9.md` ran with no flags (no acceptance-test report exists). It printed nothing and exited 0, so every item has a row and the hash is current.
- I read every claim row against its test name. Each claim has a row whose failing line asserts that claim.
- The script does not list the two new `it.each` tables as items: the `stepKind` table at `step-annotations.test.ts:76` and the `ageWait` table at `wait-detail.test.ts:613`. Their rows are covered by the breaks named in the record's `:81` and `:145` rows, which I checked row by row.
- Pre-existing tests edited are all allowed by the ticket's named items and its rule for existing tests. The deleted whole-class test (`effects.test.ts`) is replaced by the `isAgeUpTech` describe, as the ticket directs.
- No three-or-more copied blocks. The wing cases are tables, and setup is shared through `abbasidAt` and `simulate` in `age-up.test.ts` and `researching` in `wait-detail.test.ts`.

## Lint and build

- `npx tsc --noEmit && npm run lint:dup` (scratch, node_modules linked): no type errors, 0 clones.
- `npx next build` (scratch): compiled, every route listed.

## Review bot

`reviewBot.cli` and `rulesFile` are empty: section skipped. No bot findings to reconcile.

## Conventions

- `age-up.ts` follows `landmarks.ts` and `research.ts`: 2-space indent, semicolons, type-only imports of `EngineState`, and a one-line doc comment ending in the doc section in parentheses.
- `age-up.test.ts` follows `simulate-construction.test.ts`: 4-space indent, no semicolons, `run` and `editGameData` from `test-helpers.ts`.
- `ruleContext` moved to `engine-common.ts` beside `markCompleted`, as the ticket allowed, and `simulate.ts` keeps 16 exports.
- No helper or constant is copied from another `lib/aoe4-build-order/` module. No existing last-age constant exists: I searched for `MAX_AGE`, `LAST_AGE` and `=== 4`.

## UI inspection

- I started `npx next dev -p 3917` from the task checkout. `serve.sh` started it, but the sandbox gives each command its own network, so the inspect run could not reach it. I stopped it with `serve.sh stop 3917`.
- I reran with `inspect.cjs` starting and killing its own `next dev` (process group) in the same command.
- What I loaded: `/apps/aoe4-build-order` at 1200, 1280, 1800 and 375 px, with the text `civ: abbasid / start -> sheep / produce villager ... / @0:00 build house-of-wisdom ... / research economic-wing / research wheelbarrow / build archery-range ...`. Auto-run status was `current` at every width.
- Step kind: the `research economic-wing` gutter line is `data-kind="age-up"` with border `rgb(13, 110, 253)` (blue). `research wheelbarrow` is `research` with `rgb(13, 202, 240)` (cyan). So the two kinds look different.
- Clipped overflow inside annotation lines: none at any width. Document horizontal overflow: none at 1200, 1280 or 1800. It does overflow at 375, which is below the page minimum, and this diff adds no layout.
- Screenshot `editor-1280.png` read: the wing line has a blue bar and the wheelbarrow line a cyan bar. No clipping or overlap.
- `serve.sh status 3917` reports stopped, and no `next dev -p 3917` process remains.

## Non-blocking notes

- `wait-detail.ts:33` takes the wing's name from the entry in production (`entry.name`). The ticket says "the name of the tech's baseId", which `named(state, baseId)` gives as the first entry's name. Every wing tier in the shipped snapshot has the same name, so the output is identical. A future snapshot that named tiers differently would make the two diverge.
- `components/apps/aoe4-build-order/step-table-model.ts:22` defaults a new Table-view research row to `options.techs[0]`. Wings are now in `techs` (the ticket requires it), so for Abbasid the default may now be a wing. That follows from the ticket's scope, and I did not check which tech now sorts first.
- `simulate-construction.test.ts:211` checks the claim "completes it by the next step start" through two assertions together: `seen[1] === 100` (`:215`) and `steps[1].startedAt === 100` (`:216`). The claim row cites `:216` alone. Together they check the claim.
- `docs/aoe4-build-order.md:328-329` breaks the line early ("at the tier" / "of the current age"). It is cosmetic.
- The M19 design's Modules table still lists `advanceAge(state, ctx, source)`. The ticket and the design's Contracts block both drop `source`, so the code follows the contract.

## Coverage

- Reviewed in full: every production file in the diff (`age-up.ts`, `effects.ts`, `engine-common.ts`, `research.ts`, `simulate.ts`, `wait-detail.ts`, `model.ts`, `schema.ts`, `step-annotations.ts`, `pages/apps/aoe4-build-order.tsx`); every test and spec diff; the docs, READMEs and `ARCHITECTURE.md` diffs; and the OpenAPI descriptions plus the `abbasidWing` examples (structure and key values, not every line of the 1740-line 200 example).
- Callers checked by search: `stepKind`, `AGE_UP_CLASS`, `rejectedTechs`, `isLandmark`, `ages`. LSP was not available.
- REPO.md Review checklist:
  - Every diff: I ran `next build` and loaded the touched page.
  - AoE4 build order: no copied helper. Engine rule changes are checked against `docs/aoe4-build-order.md`. UI screenshots were taken at 1200, 1280 and 1800, plus 375 for the below-minimum check. A highlight change is visible (border colour).
- Not run, as the role requires: acceptance and Playwright specs. Those criteria are judged from the specs and the implementer's run record.
- Spec-checklist items applied: Contracts, Scope, Naming, A1-A3. Site-wide S1-S3 applies through `pages/apps/**`: no cross-app import, no new page, no new input.

## Required fixes

- [ ] lib/aoe4-build-order/effects.ts:48 - (text) Replace the doc comment with exactly: `/** Whether an entry is an age-up technology: a technology with the whole class \`age_up_upgrade\`, whose completion can advance the age (Model rules). */`

## Verdict
verdict: REQUEST_CHANGES
tip: bbf0acce9a221352cc73a993318426a063a685a8
text-only: yes
