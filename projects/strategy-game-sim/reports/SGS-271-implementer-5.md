# SGS-271 implementer report 5

- Ticket: SGS-271 (Ship the Abbasid Eco Wing 2TC build with its guide reference check and a browser proof of the wing age-up), risk standard
- Branch: `sgs-271-eco-wing-2tc`, base `main` (`e4bb0a3`)
- Tip: `0698ca59e16bf26544cefc067f2d1b03a94939b6` (three commits on top of the base)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-271-eco-wing-2tc`

## Stop rule: not triggered, with one finding to rule on

Measured at default inputs on Abbasid data (horizon 420 s):

- Feudal `reachedAt` = 241.0667 s (5.07 s after the guide's 236 s; limit 15 s).
- Villagers at Feudal = 18 (6 starting plus 12 produced, read at the 240 s sample; the 245 s sample is still 12). The guide says 17; the difference is 1 (limit: more than 1 stops).

No hand value was tuned toward the reference. The build was written once from the guide steps and measured; the only edit after the first measurement was adding the mill below, which did not move Feudal (241.0667 s with and without it).

**Finding for review (a transcription addition, not tuning).** The first transcription, with exactly the guide's listed steps, left `fresh-foodstuffs` waiting on `prerequisite` (a missing `mill`) for the rest of the run: a `step-stuck` warning, and the second town center behind it never reached. The Abbasid data requires a Mill for Fresh Foodstuffs (`waitingFor: building mill`), and the guide's step list from the launch message has no mill step, though the guide queues Fresh Foodstuffs and so must have built one. I added `build mill from berry then berry` right after the house. Its position (before the 0:20 gold rally) is my choice, not the guide's; the README entry says so. The owner may want to replace it with the guide's actual mill time. The guide page was not fetched (no network tool in this environment), so no difference between the page and the supplied step list is known.

## Files touched

- `data/aoe4-build-order/builds/abbasid-eco-wing-2tc.json`: new build, 16 steps, civ `abbasid`, source the guide URL, start `villagers {berry 5, sheep 1}` and `rally berry`, integers only.
- `lib/aoe4-build-order/builds.ts`: one import and one list entry after `abbasidDarkAge`.
- `lib/aoe4-build-order/builds.test.ts`: inverted the "only Abbasid one, last" test; new `Abbasid Eco Wing 2TC build` describe (6 tests); `numbersIn` and `expectAllStartedNoneStuck` hoisted to module level so both Abbasid describes share them (jscpd).
- `acceptance/aoe4-abbasid-wing.spec.ts`: new Playwright spec (Eco Wing 2TC page proof, Dark Age control).
- `acceptance/aoe4-abbasid-shipped-build.spec.ts`: inverted the one-Abbasid test, selects the Dark Age opening by name, new Eco Wing 2TC API case.
- `docs/aoe4-build-order-ui.md`: prebuilt-builds paragraphs (six builds; each Abbasid build's bar; the reference check).
- `data/aoe4-build-order/README.md`: Prebuilt builds bar statement and the `abbasid-eco-wing-2tc` entry.

## Trigger choices (guide wording to trigger kind)

| step | trigger | why |
|---|---|---|
| House of Wisdom, house, mill | `time 0` on the House of Wisdom, then none (chain) | guide 0:00 |
| rally to gold, mining camp (2 builders) | `time 20` | guide "0:20" |
| rally to sheep | `time 60` | guide "1:00" |
| `research economic-wing` | `time 130` | guide "2:10, click the Economic Wing" |
| `move 5 sheep to wood`, rally to stone, stone mining camp, house | `time 132`, then chain | guide "2:12" |
| `research fertile-crescent`, `fresh-foodstuffs` | none (start at Feudal, gated by the wing) | guide "3:56 Feudal arrives; queue" |
| rally to wood | `villagers 18` | guide "then 18 villagers: rally new villagers to wood" |
| second town center, 6 builders from stone | `time 275` | guide "4:35" |

Choices not dictated by the guide: HoW has one builder from sheep (guide: "1 builds the House of Wisdom, then goes to sheep"), the house is built from berry; the 5 villagers at wood from 2:12 are the `move 5 sheep to wood`; "until 6 are there" for stone is expressed as the rally to stone until the 18-villager rally to wood; the mill (above).

## Tests run

- `lib/aoe4-build-order/builds.test.ts`: 77 passed. Encodes: the list order (English four, Dark Age opening, Eco Wing 2TC); the build's civ, source, start rally, integer-only values, Abbasid validity, English `unknown-id`, the `civ: abbasid` first paste line; Feudal within 15 s of 236 and villagers within 1 of 17; every non-reaction step starts, none waiting, the second town center completes by 420 s; the Economic Wing step's `completedAt` equals the age-2 `reachedAt` and the only `age-up` marker is at that time; no production-floors row.
- Full `npm test`: 141 files passed, 1 skipped (the live blob test, a documented gap); 4662 passed, 2 skipped. Run before the last two test-only commits; the final-tip re-run covered `builds.test.ts` (77 passed) and the two acceptance specs.
- Looping unit files, each run alone after the change, all unedited: `simulate-skip.test.ts` 24 passed; `simulate-series.test.ts` 39 passed; `simulate-repeat.test.ts` 18 passed; `simulate-wait-details.test.ts` 37 passed; `snapshot-change.test.ts` 3 passed; `simulate-api.acceptance.test.ts` 21 passed; `schema.test.ts` 425 passed; `saved-builds.test.ts` 84 passed.
- Page specs run alone (no edit needed): `aoe4-build-order-from` 10 passed; `aoe4-build-order-client-check` 16; `aoe4-save-open` 10; `aoe4-my-builds` 76; `aoe4-auto-run` 14; `aoe4-step-annotations` 32; `aoe4-build-sets` 54; `aoe4-page-search` 27; `aoe4-save-status` 19.
- Acceptance spec files added or edited, each with the single-file invocation (`npm run acceptance:setup` first in the same `run.sh` call as the link step, then Playwright on the file): `acceptance/aoe4-abbasid-wing.spec.ts` (`npx playwright test acceptance/aoe4-abbasid-wing.spec.ts`: 2 passed) and `acceptance/aoe4-abbasid-shipped-build.spec.ts` (`npx playwright test acceptance/aoe4-abbasid-shipped-build.spec.ts`: 5 passed). The wing spec warms the route in a `beforeAll`; neither spec skips or branches on the environment.

## Pre-existing tests edited

- `lib/aoe4-build-order/builds.test.ts` "is the last shipped build and the only Abbasid one, behind the English builds in order": now "is the first Abbasid build, listed before the Eco Wing 2TC and behind the English builds in order", asserting the exact list (English four, Dark Age opening, Eco Wing 2TC). Ticket rule: the first named inversion.
- `acceptance/aoe4-abbasid-shipped-build.spec.ts` "exactly one Abbasid build is shipped, after every English build": now asserts both Abbasid builds, in order, as the last two. Ticket rule: the second named inversion. `ABBASID_BUILD` is now found by name instead of `SHIPPED[0]` (ticket instruction); the 150 s tests keep their assertions.
- `lib/aoe4-build-order/builds.test.ts` "starts every non-reaction step and leaves no step waiting or stuck by 150 s" (Dark Age describe): its four assertions moved unchanged into the shared `expectAllStartedNoneStuck` helper because the new test repeated them and `lint:dup` failed. No assertion changed. Also `numbersIn` moved to module level, no change in behavior. Not covered by a ticket rule; flagged for review.

## Doc claims

- `docs/aoe4-build-order-ui.md`: "The two Abbasid prebuilt builds have no production-floors row and run their own bars, not the long-horizon bars above" (`production-floors.ts` has the four English rows; test `has no production-floors row`).
- "The Dark Age opening, at a Dark Age horizon: every non-reaction step has started, no step is `waiting`, there is no `step-stuck` warning, and the age is unchanged" (kept from the old paragraph; `builds.test.ts` Dark Age tests).
- "The Eco Wing 2TC ages up and ends at its second town center: at a horizon past it every non-reaction step has started, no step is `waiting`, there is no `step-stuck` warning, and its `economic-wing` research step is the one whose completion produces the Feudal age entry and its age-up marker" (`builds.test.ts` "starts every non-reaction step..." and "has the Economic Wing research step produce...").
- "Feudal is reached within 15 s of the guide's Feudal time, with the villager count at that time within 1 of the guide's" (`builds.test.ts` "reaches Feudal within 15 s...").
- "The six prebuilt builds are ... `Abbasid Dark Age opening` and `Abbasid Eco Wing 2TC`" (`builds.ts` list, four English plus two).
- `data/aoe4-build-order/README.md` bar statement: "The Abbasid builds meet their own bars instead, by rule, on Abbasid data at default inputs" with the Dark Age and Eco Wing bars (same tests as above; the Eco bar "at a horizon past its second Town Center" is the 420 s test).
- The `abbasid-eco-wing-2tc` entry: the step order and triggers match the JSON; "The start puts five villagers on berries and one on sheep" (`start.villagers`); "Reaching Feudal is not a step: the Economic Wing research advances the age on completion, and the Fertile Crescent research waits for that wing" (`age-up.ts:advanceAge` called from `research.ts` `complete`; `rules/abbasid.json` `techRequires.fertile-crescent`); "the Abbasid data makes Fresh Foodstuffs require a mill" (measured wait `building mill` on the first transcription); no measured Feudal time or villager count appears in either doc.

## Pinned outputs

None. No test pins an engine output; the reference check pins the guide's 236 s and 17 villagers with a tolerance.

## Mutation checks

`at 0698ca59e16bf26544cefc067f2d1b03a94939b6 b8e2481ec16c2cf7`

Ran in the `mutate-SGS-271` scratch (`checkout.sh scratch ... mutate-SGS-271 sgs-271-eco-wing-2tc sgs-271-eco-wing-2tc`), provisioned with `link-node-modules.sh .` and `npm run acceptance:setup` through `run.sh`; the scratch was recreated once after the first test-only commit, and again held the final spec file (copied from the tip) for the page breaks. `tree-record.sh` on the task checkout before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Breaks were made with a script that edits one file in the scratch, runs the test, then `git checkout -- <file>` and `git diff --exit-code` (clean after every break). Page-spec breaks that ran before the last spec-only commit used the earlier two-line-shifted numbering; assertions and text are identical, so rows cite the final lines.

Unit rows use `npx vitest run lib/aoe4-build-order/builds.test.ts -t ...`; page and API rows use `npx playwright test <spec>` (single file).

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
| `lib/aoe4-build-order/builds.test.ts:345` | see claim rows | none | `builds.test.ts:346` |
| claim `lib/aoe4-build-order/builds.test.ts:345` Eco Wing 2TC has no row | `production-floors.ts`: add a row named `Abbasid Eco Wing 2TC` | none | `builds.test.ts:346` |
| claim `lib/aoe4-build-order/builds.test.ts:345` the table is still the four English builds | `production-floors.ts`: add a row named `Abbasid Dark Age opening` | none | `builds.test.ts:347` |
| `lib/aoe4-build-order/builds.test.ts:346` | `production-floors.ts`: add a row named `Abbasid Eco Wing 2TC` | none | `builds.test.ts:346` |
| `lib/aoe4-build-order/builds.test.ts:347` | `production-floors.ts`: add a row named `Abbasid Dark Age opening` | none | `builds.test.ts:347` |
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
| `acceptance/aoe4-abbasid-wing.spec.ts:27` | see claim rows | none | `aoe4-abbasid-wing.spec.ts:34` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:27` runs it as Abbasid | `civ-select.tsx`: `value="english"` | civ select not following the build | `aoe4-abbasid-wing.spec.ts:34` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:27` marks Feudal on the chart | `line-chart.tsx`: age-up markers not rendered, and separately `data-at` off by 1 | none | `aoe4-abbasid-wing.spec.ts:35` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:27` reads the Economic Wing step as an age-up | `step-annotations.ts`: research steps always `research` | kind from the step's tech ignored | `aoe4-abbasid-wing.spec.ts:39` |
| `acceptance/aoe4-abbasid-wing.spec.ts:28` | eco JSON wing research changed to `military-wing` (no `economic-wing` step) | none | `aoe4-abbasid-wing.spec.ts:28` |
| `acceptance/aoe4-abbasid-wing.spec.ts:32` | eco JSON Economic Wing trigger 130 to 3600 | none | `aoe4-abbasid-wing.spec.ts:32` |
| `acceptance/aoe4-abbasid-wing.spec.ts:34` | `civ-select.tsx`: `value="english"` | none | `aoe4-abbasid-wing.spec.ts:34` |
| `acceptance/aoe4-abbasid-wing.spec.ts:35` | `line-chart.tsx`: filter out `age-up` markers before rendering | none | `aoe4-abbasid-wing.spec.ts:35` |
| `acceptance/aoe4-abbasid-wing.spec.ts:36` | `line-chart.tsx`: `data-at={marker.at + 1}` | none | `aoe4-abbasid-wing.spec.ts:36` |
| `acceptance/aoe4-abbasid-wing.spec.ts:39` | `step-annotations.ts`: research steps always `research` | none | `aoe4-abbasid-wing.spec.ts:39` |
| `acceptance/aoe4-abbasid-wing.spec.ts:42` | see claim rows | none | `aoe4-abbasid-wing.spec.ts:49` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:42` no age marker | `line-chart.tsx`: draw a fake age-up marker when none exist | a marker drawn for a run with no age-up | `aoe4-abbasid-wing.spec.ts:49` |
| claim `acceptance/aoe4-abbasid-wing.spec.ts:42` no age-up step | `step-annotations.ts`: every `build` step kind `age-up` | House of Wisdom read as an age-up | `aoe4-abbasid-wing.spec.ts:52` |
| `acceptance/aoe4-abbasid-wing.spec.ts:45` | `line-chart.tsx`: filter out `age-up` markers before rendering | none | `aoe4-abbasid-wing.spec.ts:45` |
| `acceptance/aoe4-abbasid-wing.spec.ts:48` | `rules/abbasid.json` starting age 1 to 2 | none | `aoe4-abbasid-wing.spec.ts:48` |
| `acceptance/aoe4-abbasid-wing.spec.ts:49` | `line-chart.tsx`: draw a fake age-up marker when none exist | none | `aoe4-abbasid-wing.spec.ts:49` |
| `acceptance/aoe4-abbasid-wing.spec.ts:52` | `step-annotations.ts`: every `build` step kind `age-up` | none | `aoe4-abbasid-wing.spec.ts:52` |

Assertions removed because no break could fail them on their own: in the Eco describe the `numbers.length > 0` guard and the "not last" assertion (the exact-list assertion already implies it); in the wing spec the `status 200` check inside `choose` and both `chart-population` visible checks (`openPage` and the marker counts fail first). The `step-stuck` assertion inside `expectAllStartedNoneStuck` is the Dark Age test's own pre-existing line and cannot fail without the waiting assertion before it failing first (a step-stuck warning is emitted only for a step with status `waiting`), so the Eco test's name claims "no step waiting", not "stuck"; the Eco describe's criterion "no `step-stuck` warning" is covered through that equivalence and by the inherited assertion.

## Codegen, build, lint

- `codegen`: not set. `build`: `link-node-modules.sh . && npx next build` passed (before the last two test-only commits; they change no non-test file). `lint` (`npx tsc --noEmit && npm run lint:dup`): zero issues, re-run at the final tip.
- Every acceptance spec I added or edited ran with a single-file invocation; none is blocked.

## Invariant check

- A1: the build holds no game number beyond guide-derived times, counts and builder counts; every cost, time and rate is read from the data. Upheld.
- A2: no step spends before it can pay (the Eco Wing, Fertile Crescent and town center wait for resources: the wing started at 141 s against a 130 s trigger). Upheld.
- A3: no randomness added; the reference check is deterministic. Upheld.
- English results and the Dark Age opening's results are unchanged: no rule or data file other than the new build changed; the Dark Age tests, the English loops and every listed spec pass unedited.

## Unverified assumptions added to the ticket

None.

## Defects fixed in code this ticket adds or changes

None found beyond the missing mill above (first transcription left `fresh-foodstuffs` and everything after it waiting; covered by the "no step waiting" and "completes the second town center" assertions, whose breaks are in the table).

## Out-of-scope findings

- The Abbasid data requires a Mill to research Fresh Foodstuffs, and the Abbasid Dark Age opening README entry's text predates the Economic Wing; neither is a defect in code this diff touches. The data rule (`waitingFor mill`) is the likely cause of the guide-vs-engine gap above, not a rule from SGS-266..270 that moves Feudal.

## Verdict

verdict: needs_review
tip: 0698ca59e16bf26544cefc067f2d1b03a94939b6
