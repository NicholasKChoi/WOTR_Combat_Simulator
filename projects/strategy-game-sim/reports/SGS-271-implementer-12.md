# SGS-271 implementer report 12

- Ticket: SGS-271, rework pass for review 11 (`## Rework 1` Required fixes)
- Branch: `sgs-271-eco-wing-2tc`, base `main`
- Tip: `e2fffd6cb8a8377fca90adcc7936c6211eedbb34` (one commit on top of `2a2934de7b958fceace7d08966c457b3c9c42d02`)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-271-eco-wing-2tc`
- No `checkout.sh task` call was made (checkout resumed as is, tip matched the stated tip); no `origin/sgs-271-eco-wing-2tc` ref exists, so the own-commit check does not apply.

## Rework checklist

- [x] `lib/aoe4-build-order/builds.test.ts:348`: deleted the redundant `expect(house).toBeGreaterThanOrEqual(0)` (the mill assertion now at :348 already fails when no house step exists, since `steps[-1 + 1]` is the first step, not the mill) and dropped its mutation row.
- The optional `step-run` wait in `acceptance/aoe4-abbasid-wing.spec.ts` was not added: the review itself says it assumes a `Building` badge renders in that row, which is unverified, and the recorded break already fails the zero-count at line 54.

## Files touched

- `lib/aoe4-build-order/builds.test.ts`: removed one assertion in `builds a mill from berry, returning to berry, right after the house step`.

## Tests run

- `lib/aoe4-build-order/builds.test.ts` mill test: passes at the tip (run in the mutation scratch before each break and confirmed failing only under breaks). The file's other 77 tests are untouched. No acceptance spec changed this pass, so none was run.

## Pre-existing tests edited

None.

## Doc claims

None added or changed.

## Pinned outputs

None.

## Mutation checks

`at e2fffd6cb8a8377fca90adcc7936c6211eedbb34 5113fae60e929f25`

Ran in the `mutate-SGS-271` scratch (`checkout.sh scratch ... mutate-SGS-271 sgs-271-eco-wing-2tc sgs-271-eco-wing-2tc`), provisioned with `bin/link-node-modules.sh .` through `run.sh`; each break edited one file, ran the test, then `git checkout -- .` with `git diff --exit-code` clean. `tree-record.py` on the task checkout before and after: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match), no status entries. Breaks re-run this pass: the two new on the mill test (both house steps changed to `barracks`, failing at `builds.test.ts:348`; mill step building changed to `lumber-camp`, failing at `builds.test.ts:348`). Every other row carries its break from implementer report 10 at the same text; rows in `builds.test.ts` after the deleted line moved up by one line, and the spec rows did not move. Unit rows use `npx vitest run lib/aoe4-build-order/builds.test.ts -t ...`; page and API rows use `npx playwright test <spec>` (single file).

| item | break | alternative substituted | failing assertion |
|---|---|---|---|
| `lib/aoe4-build-order/builds.test.ts:32` | eco build house step `repeat: 2` (17 rows for 16 steps) | none | `builds.test.ts:32` |
| `lib/aoe4-build-order/builds.test.ts:34` | Dark Age build lumber-camp trigger `villagers 999` (never starts) | none | `builds.test.ts:34` |
| `lib/aoe4-build-order/builds.test.ts:203` | see claim rows | none | `builds.test.ts:205` |
| claim `lib/aoe4-build-order/builds.test.ts:203` Dark Age opening first, Eco Wing 2TC second | `builds.ts` list: swap the two Abbasid entries | Eco Wing 2TC before the Dark Age opening | `builds.test.ts:205` |
| claim `lib/aoe4-build-order/builds.test.ts:203` behind the English builds, in order | `builds.ts`: move `english1tc` to after the Eco entry | an English build after an Abbasid one | `builds.test.ts:205` |
| claim `lib/aoe4-build-order/builds.test.ts:203` Eco Wing 2TC present | `builds.ts`: drop the Eco entry | Eco Wing 2TC missing | `builds.test.ts:205` |
| `lib/aoe4-build-order/builds.test.ts:205` | `builds.ts`: swap the two Abbasid entries | Eco before Dark Age | `builds.test.ts:205` |
| `lib/aoe4-build-order/builds.test.ts:302` | see claim rows | none | `builds.test.ts:304` |
| claim `lib/aoe4-build-order/builds.test.ts:302` guide URL as source | eco JSON `source` URL changed | none | `builds.test.ts:305` |
| claim `lib/aoe4-build-order/builds.test.ts:302` a start rally | eco JSON `start.rally` key renamed | none | `builds.test.ts:306` |
| claim `lib/aoe4-build-order/builds.test.ts:302` only non-negative integers | eco JSON trigger `seconds` 275 to 275.5, and separately to -275 | none | `builds.test.ts:308` |
| `lib/aoe4-build-order/builds.test.ts:304` | eco JSON `civ` to `english` | none | `builds.test.ts:304` |
| `lib/aoe4-build-order/builds.test.ts:305` | eco JSON `source` URL changed | none | `builds.test.ts:305` |
| `lib/aoe4-build-order/builds.test.ts:306` | eco JSON `start.rally` key renamed | none | `builds.test.ts:306` |
| `lib/aoe4-build-order/builds.test.ts:311` | see claim rows | none | `builds.test.ts:312` |
| claim `lib/aoe4-build-order/builds.test.ts:311` valid on Abbasid data | eco JSON building `house-of-wisdom` to `house-of-nothing` | none | `builds.test.ts:312` |
| claim `lib/aoe4-build-order/builds.test.ts:311` rejected by the English catalog with unknown-id | `schema.ts` `checkBuildOrder`: every issue code returned as `invalid` | English catalog accepting order with a different code | `builds.test.ts:314` |
| claim `lib/aoe4-build-order/builds.test.ts:311` starts with the civ line | `parse-text.ts` `formatBuildOrderText`: omit the civ line for abbasid | none | `builds.test.ts:315` |
| `lib/aoe4-build-order/builds.test.ts:312` | eco JSON building `house-of-wisdom` to `house-of-nothing` | none | `builds.test.ts:312` |
| `lib/aoe4-build-order/builds.test.ts:314` | `schema.ts` `checkBuildOrder`: every issue code returned as `invalid` | none | `builds.test.ts:314` |
| `lib/aoe4-build-order/builds.test.ts:315` | `parse-text.ts` `formatBuildOrderText`: omit the civ line for abbasid | none | `builds.test.ts:315` |
| `lib/aoe4-build-order/builds.test.ts:318` | see claim rows | none | `builds.test.ts:323` |
| claim `lib/aoe4-build-order/builds.test.ts:318` Feudal reached within 15 s of the guide time | eco JSON Economic Wing trigger 130 to 160 (Feudal about 260 s) | Feudal late by more than 15 s | `builds.test.ts:323` |
| claim `lib/aoe4-build-order/builds.test.ts:318` villager count within 1 | eco JSON `start.villagers.berry` 5 to 6 (one more starting villager, 19 at Feudal) | villager count off by 2 | `builds.test.ts:324` |
| `lib/aoe4-build-order/builds.test.ts:321` | eco JSON Economic Wing trigger 130 to 3600 (no Feudal in 420 s) | none | `builds.test.ts:321` |
| `lib/aoe4-build-order/builds.test.ts:323` | eco JSON Economic Wing trigger 130 to 160 | none | `builds.test.ts:323` |
| `lib/aoe4-build-order/builds.test.ts:324` | eco JSON `start.villagers.berry` 5 to 6 | none | `builds.test.ts:324` |
| `lib/aoe4-build-order/builds.test.ts:327` | see claim rows | none | `builds.test.ts:332` |
| claim `lib/aoe4-build-order/builds.test.ts:327` starts every non-reaction step | eco JSON second town center trigger to `villagers 999` | step never starts | `builds.test.ts:34` |
| claim `lib/aoe4-build-order/builds.test.ts:327` no step waiting | eco JSON second town center `builders` 6 to 60 | step armed, never starts | `builds.test.ts:33` |
| claim `lib/aoe4-build-order/builds.test.ts:327` second town center completes by 420 s | eco JSON second town center trigger 275 to 400 | town center late | `builds.test.ts:332` |
| `lib/aoe4-build-order/builds.test.ts:331` | eco JSON second town center building changed to `house` | none | `builds.test.ts:331` |
| `lib/aoe4-build-order/builds.test.ts:332` | eco JSON second town center trigger 275 to 400 | none | `builds.test.ts:332` |
| `lib/aoe4-build-order/builds.test.ts:335` | see claim rows | none | `builds.test.ts:341` |
| claim `lib/aoe4-build-order/builds.test.ts:335` the wing step produces the Feudal age entry | `age-up.ts` `advanceAge`: `reachedAt: state.time - 1` | age entry not at the wing's completion | `builds.test.ts:341` |
| claim `lib/aoe4-build-order/builds.test.ts:335` the age-up marker | `age-up.ts` `advanceAge`: marker at `state.time + 1` | marker off the age entry | `builds.test.ts:342` |
| `lib/aoe4-build-order/builds.test.ts:338` | eco JSON wing research changed to `fertile-crescent` (no `economic-wing` step) | none | `builds.test.ts:338` |
| `lib/aoe4-build-order/builds.test.ts:340` | eco JSON Economic Wing trigger 130 to 3600 | none | `builds.test.ts:340` |
| `lib/aoe4-build-order/builds.test.ts:341` | `age-up.ts` `advanceAge`: `reachedAt: state.time - 1` | none | `builds.test.ts:341` |
| `lib/aoe4-build-order/builds.test.ts:342` | `age-up.ts` `advanceAge`: marker at `state.time + 1` | none | `builds.test.ts:342` |
| `lib/aoe4-build-order/builds.test.ts:345` | see claim rows | none | `builds.test.ts:348` |
| claim `lib/aoe4-build-order/builds.test.ts:345` a mill, not another building | eco JSON mill step `building` changed to `lumber-camp` (re-run) | another building in the mill slot | `builds.test.ts:348` |
| claim `lib/aoe4-build-order/builds.test.ts:345` built from berry | eco JSON mill step `from` berry to sheep | built from another resource | `builds.test.ts:348` |
| claim `lib/aoe4-build-order/builds.test.ts:345` returning to berry | eco JSON mill step `then` berry to sheep | returns to another resource | `builds.test.ts:348` |
| claim `lib/aoe4-build-order/builds.test.ts:345` right after the house step | eco JSON: mill step moved after the 0:20 gold rally (the mill placed later in the build); and both house steps (JSON index 2 and 11) changed to `barracks`, so `findIndex` is -1 and `steps[0]` is not the mill (re-run) | the mill one step later | `builds.test.ts:348` |
| `lib/aoe4-build-order/builds.test.ts:348` | eco JSON mill step `from` berry to sheep; and both house steps changed to `barracks` (re-run) | none | `builds.test.ts:348` |
| `lib/aoe4-build-order/builds.test.ts:351` | see claim rows | none | `builds.test.ts:352` |
| claim `lib/aoe4-build-order/builds.test.ts:351` Eco Wing 2TC has no row | `production-floors.ts`: add a row named `Abbasid Eco Wing 2TC` | none | `builds.test.ts:352` |
| claim `lib/aoe4-build-order/builds.test.ts:351` the table is still the four English builds | `production-floors.ts`: add a row named `Abbasid Dark Age opening` | none | `builds.test.ts:353` |
| `lib/aoe4-build-order/builds.test.ts:352` | `production-floors.ts`: add a row named `Abbasid Eco Wing 2TC` | none | `builds.test.ts:352` |
| `lib/aoe4-build-order/builds.test.ts:353` | `production-floors.ts`: add a row named `Abbasid Dark Age opening` | none | `builds.test.ts:353` |
| `acceptance/aoe4-abbasid-shipped-build.spec.ts:16` | see claim rows | none | `aoe4-abbasid-shipped-build.spec.ts:17` |
| claim `acceptance/aoe4-abbasid-shipped-build.spec.ts:16` Dark Age opening then Eco Wing 2TC | `builds.ts`: swap the two Abbasid entries | Eco before Dark Age | `aoe4-abbasid-shipped-build.spec.ts:17` |
| claim `acceptance/aoe4-abbasid-shipped-build.spec.ts:16` after every English build | `builds.ts`: `english1tc` moved after the Eco entry | an English build last | `aoe4-abbasid-shipped-build.spec.ts:18` |
| `acceptance/aoe4-abbasid-shipped-build.spec.ts:17` | `builds.ts`: swap the two Abbasid entries | none | `aoe4-abbasid-shipped-build.spec.ts:17` |
| `acceptance/aoe4-abbasid-shipped-build.spec.ts:18` | `builds.ts`: `english1tc` moved after the Eco entry | none | `aoe4-abbasid-shipped-build.spec.ts:18` |
| `acceptance/aoe4-abbasid-shipped-build.spec.ts:21` | see claim rows | none | `aoe4-abbasid-shipped-build.spec.ts:27` |
| claim `acceptance/aoe4-abbasid-shipped-build.spec.ts:21` simulates past Feudal with a Feudal entry in ages | eco JSON Economic Wing trigger 130 to 3600 | no Feudal in 420 s | `aoe4-abbasid-shipped-build.spec.ts:27` |
| claim `acceptance/aoe4-abbasid-shipped-build.spec.ts:21` answers a valid result | `simulate.ts` result gains an extra field `bogusField` | none | `aoe4-abbasid-shipped-build.spec.ts:25` |
| `acceptance/aoe4-abbasid-shipped-build.spec.ts:23` | eco JSON building `house-of-wisdom` to `house-of-nothing` (400) | none | `aoe4-abbasid-shipped-build.spec.ts:23` |
| `acceptance/aoe4-abbasid-shipped-build.spec.ts:26` | `simulate.ts` result `civ` forced to `english` | none | `aoe4-abbasid-shipped-build.spec.ts:26` |
| `acceptance/aoe4-abbasid-shipped-build.spec.ts:27` | eco JSON Economic Wing trigger 130 to 3600 | none | `aoe4-abbasid-shipped-build.spec.ts:27` |
| `acceptance/aoe4-abbasid-wing.spec.ts:24` | eco JSON building `house-of-wisdom` to `house-of-nothing` (warm-up gets 400) | none | `aoe4-abbasid-wing.spec.ts:24` |
| `acceptance/aoe4-abbasid-wing.spec.ts:27` | see claim rows | none | `aoe4-abbasid-wing.spec.ts:41` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:27` runs it as Abbasid | `civ-select.tsx`: `value="english"` | civ select not following the build | `aoe4-abbasid-wing.spec.ts:34` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:27` marks Feudal on the chart | `line-chart.tsx`: age-up markers not rendered, and separately `data-at` off by 1 | none | `aoe4-abbasid-wing.spec.ts:35` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:27` reads the Economic Wing step as an age-up (rendered `Age up` badge text) | `step-annotation.tsx` `StepKindBadge`: `return label === null \|\| kind === 'age-up' ? null : (...)` (no badge for age-up; row `data-kind` stays `age-up`, line 40 still passes) | the row marked only by its attribute | `aoe4-abbasid-wing.spec.ts:41` |
| `acceptance/aoe4-abbasid-wing.spec.ts:28` | eco JSON wing research changed to `military-wing` (no `economic-wing` step) | none | `aoe4-abbasid-wing.spec.ts:28` |
| `acceptance/aoe4-abbasid-wing.spec.ts:32` | eco JSON Economic Wing trigger 130 to 3600 | none | `aoe4-abbasid-wing.spec.ts:32` |
| `acceptance/aoe4-abbasid-wing.spec.ts:34` | `civ-select.tsx`: `value="english"` | none | `aoe4-abbasid-wing.spec.ts:34` |
| `acceptance/aoe4-abbasid-wing.spec.ts:35` | `line-chart.tsx`: filter out `age-up` markers before rendering | none | `aoe4-abbasid-wing.spec.ts:35` |
| `acceptance/aoe4-abbasid-wing.spec.ts:36` | `line-chart.tsx`: `data-at={marker.at + 1}` | none | `aoe4-abbasid-wing.spec.ts:36` |
| `acceptance/aoe4-abbasid-wing.spec.ts:40` | `step-annotations.ts`: research steps always `research` | none | `aoe4-abbasid-wing.spec.ts:40` |
| `acceptance/aoe4-abbasid-wing.spec.ts:41` | `step-annotation.tsx` `StepKindBadge`: renders nothing for `age-up` while `data-kind` stays `age-up` | none | `aoe4-abbasid-wing.spec.ts:41` |
| `acceptance/aoe4-abbasid-wing.spec.ts:44` | see claim rows | none | `aoe4-abbasid-wing.spec.ts:51` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:44` no age marker | `line-chart.tsx`: draw a fake age-up marker when none exist | a marker drawn for a run with no age-up | `aoe4-abbasid-wing.spec.ts:51` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:44` no age-up step (rendered `Age up` badge count 0) | `step-annotations.ts:140` `stepKind`: `return 'age-up'` for every `build` step (the Dark Age rows render 4 `Age up` badges) | House of Wisdom read as an age-up | `aoe4-abbasid-wing.spec.ts:54` |
| `acceptance/aoe4-abbasid-wing.spec.ts:47` | `line-chart.tsx`: filter out `age-up` markers before rendering | none | `aoe4-abbasid-wing.spec.ts:47` |
| `acceptance/aoe4-abbasid-wing.spec.ts:50` | `rules/abbasid.json` starting age 1 to 2 | none | `aoe4-abbasid-wing.spec.ts:50` |
| `acceptance/aoe4-abbasid-wing.spec.ts:51` | `line-chart.tsx`: draw a fake age-up marker when none exist | none | `aoe4-abbasid-wing.spec.ts:51` |
| `acceptance/aoe4-abbasid-wing.spec.ts:54` | `step-annotations.ts:140` `stepKind`: `return 'age-up'` for every `build` step | none | `aoe4-abbasid-wing.spec.ts:54` |

## Codegen, build, lint

- `codegen`: not set. This pass deletes one test line, so build and lint were not re-run (implementer report 10 and review 11 record them at the parent tip: build passed, tsc and `lint:dup` clean).

## Invariant check

No production code touched; A1 to A3 unaffected.

## Unverified assumptions added to the ticket

None.

## Defects fixed in code this ticket adds or changes

None beyond the review's redundant-assertion finding, fixed above.

## Out-of-scope findings

None new.

## Verdict

verdict: needs_review
tip: e2fffd6cb8a8377fca90adcc7936c6211eedbb34
