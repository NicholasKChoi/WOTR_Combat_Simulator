# SGS-284: Correct the gather and walk numbers from the calibration guides and hold every guide to its tolerance

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M21
- **Priority**: medium
- **Risk**: high
- **Invariants**: A1, A2, A3 (AoE4 Build Order Simulator)
- **Unverified assumptions**: none
- **LOC estimate**: 30 (value and `source` edits in `rules/base.json`, exception entries in the guide files, any retuned build steps; tests, `summary.json`, OpenAPI examples and docs excluded). `high` because it changes what every run computes.
- **Depends on**: SGS-281, SGS-282, SGS-283
- **On merge**: none
- **Source**: milestone criteria M21.1, M21.4, M21.5, M21.6; design/M21.md (Contracts, Behavior rules `correct a number`, `exception` and `tolerance test`, Defaults)

## Context

With the five guides stored and reported by `npm run guide-check`, the gather-trip and task-switch walk numbers (unverified, taken from a third-party calculator and an owner assumption) can be corrected against published builds. Only calibration guides may drive a change, the holdout guides check it afterwards, and from here on a test keeps every guide inside its tolerance.

## Scope

Work in this order; each step fixes the inputs of the next. `compare.ts`, the command, the engine, the guide format and the page do not change.

**0. Guides are final first.** Each guide's `build` and checkpoints are not changed to bring a result closer. A correction to a transcription cites the guide line it got wrong, and is made before any number changes. Record the baseline `npm run guide-check` output of all five guides, and pin each guide's `build` and `inputs` in `lib/aoe4-build-order/guides/guides.test.ts` (new in SGS-280; a digest per slug, as `simulate-house-gate.test.ts` does for timelines) before any number changes. A transcription correction updates its pin.

**1. Raw gather rates and carry capacities** (`rate` and `capacity` in `data/aoe4-build-order/rules/base.json`): look for a better cited source (a page that states the value and its patch). Change a value only when one is found, with that citation as its `source`; never to fit a guide. The cited fandom page answered 403 from this environment's proxy on 2027-01-01; Node's `fetch` needs `NODE_USE_ENV_PROXY=1`. Node amounts and builder scaling follow the same rule and are not searched for here.

**2. Fit** the candidates by the `correct a number` rows of design/M21.md "Behavior rules", made exact here. The candidates, in this order: the base `walkSeconds`; each node's walk (`walkSecondsCamp` and `walkSecondsTownCenter` together, equal on every node today) in the node order of `data/aoe4-build-order/rules/base.json`; each node's `dropOffSeconds` in the same order. "Old" means the value after step 1 and before any fit.

Measuring:
- The fit runs `compareGuide` on copies of the guides with every `tolerance` removed. An exception therefore never affects a trial, and no `problems` line about an exception within the default appears; step 4 settles the exceptions. Excepted checkpoints count like the others.
- The sum of a set of guides is `abs(difference) / default tolerance` over their enforced checkpoints. Every checkpoint is reached on the old numbers; if one is not, its guide ticket is wrong and the implementer reports it instead of fitting.

Evidence, which decides whether a trial value of a number may be used. It is always judged from the old numbers, in every round, so it does not depend on the order of changes:
- The number moves a checkpoint when that checkpoint's `simValue` differs between all numbers old and only this number at the trial value.
- A miss is any nonzero `difference` on the old numbers, also one within the default tolerance. It is slow when a time is later or a villager or gatherer count is lower than the guide's, and fast the other way round.
- A guide's direction is the sign of its summed misses over the enforced checkpoints the number moves, each divided by its default tolerance, slow positive and fast negative. A zero sum, or no moved checkpoint, gives no direction. So a guide with misses both ways counts once, for the side that weighs more.
- A trial value below the old one needs at least two slow calibration guides, and one above it at least two fast ones. Those guides are its evidence.

Search:
- Trial values are the old value plus or minus whole steps of 0.1 s, within `SIM_INPUT_BOUNDS`. Each round tries every allowed trial value of every candidate alone, on top of the changes kept so far. A number may change again in a later round.
- Reject a trial that leaves a calibration checkpoint unreached, moves one that is within its default tolerance outside it, or gives a calibration guide a `problems` line (faster numbers can break the circularity rule on a `time` trigger).
- Keep the trial with the lowest calibration sum, if it is lower than the sum the round started with; otherwise stop. Equal sums are settled by candidate order, then the smallest change from the value at the start of the round, then the lower value. Candidate order matters because, before a move-speed technology, a second of walk and a second of drop-off have the same effect.
- After the last round, run the holdout guides. The fit fails them when their sum is higher than on the old numbers, or one gains an unreached checkpoint or a `problems` line. While it fails, undo the newest remaining round (its number returns to its value before that round) and run them again. Nothing else is tried because of a holdout result. If no round is left, no number is fitted.

Recording:
- A fitted value's `source` is `guide fit <YYYY-MM-DD>, patch <data patch>: <slug>, <slug>[, ...]; was <old value>; <reason>`, naming exactly the guides that are the evidence for its final value, and `unverified` stays `true`.
- If no number is fitted, no number changes here, and the report and the data README say why.
- Other `source` texts in `data/aoe4-build-order/rules/base.json` that become untrue are reworded. When a node's base effective rate changes (a fitted walk or drop-off, or a raw rate or capacity from step 1), each of its trip values that is not itself fitted still says the overhead is "put in walk with drop-off 0 so the trip model reproduces the calculator rate"; it must no longer claim that. `boar`'s three trip sources say they are copied from deer; reword them if that stops being true.
- The implementer writes any fitting script in its scratch directory and does not commit it. Its report records the baseline, each round's trial sums and evidence, the chosen change, and the holdout sums on the old numbers and after each undo.

**3. Pins and builds.**
- Existing tests, unit and acceptance: a test that pins a timing, rate, digest or data value produced by a changed number takes the new value. A test of something else keeps its expected values and pins the old numbers in its setup (inputs `walkSeconds` and `trips`, or a modified `GameData`) where it can; where it drives the page or a stored build and cannot, change its setup so its precondition still holds and keep its assertions. A node whose base effective rate changes leaves both calculator cross-checks (`gather.test.ts`, `effects-gather.acceptance.test.ts`); the others stay. Examples, not a closed list: `data.acceptance.test.ts`, `data.test.ts`, `builds.test.ts` (gold run-out pin), `simulate-house-gate.test.ts` (digests), `simulate.test.ts`, `gather.test.ts`, `research.acceptance.test.ts`, `simulate-construction.test.ts`; `acceptance/aoe4-population-cap-mark.spec.ts` (the 17:46 cap, its zoom windows, and its set member that must never reach the cap), `acceptance/aoe4-simulate-api-markers.spec.ts`, `acceptance/aoe4-simulate-api-triggers.spec.ts`.
- `docs/api/openapi.json`: the simulate route's 200 examples must equal what a real run returns (`acceptance/aoe4-simulate-api-contract.spec.ts`), so derive them again.
- Prebuilt builds (`data/aoe4-build-order/builds/*.json`): retune a build's steps only where one of its bars in `builds.test.ts` (production floors, floating cap, no waiting or idle, gold reactions, Feudal reference) fails. No floor in `production-floors.ts` is lowered, its floating cap is not raised, and the other bars keep their assertions. `production-floors.test.ts` pins the floors and the cap of the base as limits.
- Search templates (`data/aoe4-build-order/search/`): the `= v` guide start values stay. If `lib/aoe4-build-order/search/examples.test.ts` fails, the deadlines and the 30 s guide windows stay; adjust the test's `handBest` point or a template's non-guide part.

**4. Exceptions, tolerance test, summary.**
- In the guide files, set an exception on every enforced checkpoint whose miss is over its default: `value` is the final miss rounded up to a multiple of 5 s (a miss already on a multiple keeps it) or to a whole villager, with its `cause` and a `reason`. Reset the `value` of the exceptions set with the guides the same way, and remove any whose miss is now within the default. The English 2 TC villager counts running ahead after Feudal are `guide-approximate` (the simulator never idles a Town Center), not a reason to slow production. The report lists each exception with its miss.
- `lib/aoe4-build-order/guides/guides.test.ts`: add the strict tolerance test, the set-level rules and the fit checks in the criteria below.
- Commit the new file `data/aoe4-build-order/guides/summary.json`, written by `npm run guide-check -- --write`, with a test that it equals a fresh `summarizeGuides` result.

**Docs** (state rules and evidence, not simulated timings):
- `docs/aoe4-build-order.md`: "Calibration and cross-check" (the trip defaults follow the calculator) and, if `walkSeconds` changes, "Task-switch walk" under the data section (5 s, an unmeasured assumption) become untrue; say how fitted numbers are chosen, which guides tune and which only check, and that a fit is not a measurement. "Gather rates" changes if a raw value does.
- `data/aoe4-build-order/README.md`: add the fit's evidence (per changed number, the guides and the direction they missed; or why none changed) and the raw-rate source search's outcome; under "Refreshing the snapshot" a step to rerun `npm run guide-check -- --write`; in the guide section, how and when exceptions are set, that their values are reset when a data change moves a miss, and that a guide's build is pinned and changes only for a transcription correction. Under "Prebuilt builds", correct every sentence the new numbers or a retune make untrue (for example the gold run-out times, and the men-at-arms trigger being "the whole second after the King's Palace completes").
- The comment in `gather.test.ts` above the calculator cross-check (all trip seeds come from those rates), and any comment near a changed pin that states the old value or derivation.

**Out of scope:** the accuracy section in the help dialog and its docs; fitting raw rates, capacities, node amounts or builder scaling; engine or comparison changes; new guides or checkpoints.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A test fails unless every `guide fit` source in `rules/base.json` has the format in Scope, sits on a `walkSeconds` or trip value with `unverified: true`, names at least two stored guides that are all calibration, and gives a `was` value that differs from the current one by whole steps of 0.1 s. Each node's camp and Town Center walk are equal. Walk and trip values without such a source still equal their old values, and none of them claims to reproduce the calculator rate on a node whose base effective rate changed. (respec 1)
- [ ] When any number carries a `guide fit` source, a test compares the stored guides, with exceptions removed, on the shipped data and on the same data with every fitted number set back to its `was` value: the calibration sum (as in Scope) is strictly lower as shipped, no calibration checkpoint within its default with the old values is outside it now, and the holdout sum is not higher. With no fitted number the test is not added and the data README gives the reason. (respec 1)
- [ ] When any number carries a `guide fit` source, a test checks its evidence by the rules in Scope: starting from every fitted number at its `was` value and setting only this number to its shipped value, each guide the source names has a moved checkpoint and the direction that fits the change (slow for a lowered number, fast for a raised one), and no other calibration guide has that direction. The test fails if a source names a guide that the number does not move, or one that misses the other way. (respec 1)
- [ ] A test fails when any stored guide's `build` or `inputs` differs from what it was before the numbers changed. A transcription correction updates that expectation, and the implementer's report cites the guide line for it. (respec 1)
- [ ] For every guide in `listGuides()`, a test fails on any enforced checkpoint that is `outside` or `not-reached` and on any `problems` line, so a miss over the default passes only with an exception that covers it.
- [ ] A test fails when the `value` of any exception in a stored guide is not that checkpoint's miss on the shipped data rounded up as in Scope, so an oversized exception fails as well as one that is too small; its rounding is shown on a seconds miss between two multiples of 5, a seconds miss on a multiple, and a villager miss. (respec 1)
- [ ] A test requires 4 to 6 guides, the five design guides (`english-2tc`, `english-1tc`, `abbasid-eco-wing-2tc`, `english-1tc-council-hall`, `abbasid-3-4-tc`) with their URLs and roles from the design "Layouts" table, at least two holdout guides, and at least one guide with an `age` 3 checkpoint.
- [ ] `data/aoe4-build-order/guides/summary.json` is committed, and a test fails when it differs from `summarizeGuides` over the stored guides on the current data.
- [ ] The implementer's report holds the fit record and the exception list described in Scope, and the source pages tried for raw rates; `npm run guide-check` exits 0.
- [ ] A test fails when any production floor (villagers, each military unit, food per minute) of any English prebuilt build is missing or below its value at the base, or the floating cap is above its value at the base. (respec 1)
- [ ] Every English and Abbasid prebuilt build still meets its bars in `builds.test.ts`, and the unit and acceptance suites pass, including the simulate API's documented examples. (respec 1)
- [ ] The model doc and the data README describe the corrected numbers, their evidence and the refresh step as listed under Docs in Scope, with no statement left that all trip defaults follow the calculator if any no longer does.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2027-01-01

- Underspecified: the fit copied the design's rules without the definitions needed to run them (what a miss, a direction and a moved checkpoint are, how ties break, how exceptions count, which change a failed holdout undoes), and nothing tested the evidence, the exception sizes, the frozen guide builds or the floors.
- Changed: Scope step 2 is now a deterministic procedure with evidence judged from the old numbers and a newest-first undo; new criteria test evidence, exception values, guide builds and floors; stale trip `source` texts are in Scope.
- No branch exists yet, so no branch work is affected.

## Rework 1 - 2027-01-01 (review, text)
Source: reports/SGS-284-review-6.md; passed tips: none; bounced tip: 6acc5a58b97e3b318aaf9fc6f363017c987d9d67

### Required fixes
- [x] data/aoe4-build-order/guides/english-2tc.json:77 - (text) set the `reason` to exactly: "After Feudal the run's Town Centers pause villagers only for the 20 s one of them researches Textiles, without the other pauses of a played game"
- [x] data/aoe4-build-order/guides/abbasid-3-4-tc.json:123 - (text) set the `reason` to exactly: "The guide adds 15 villagers in the 1:25 since 7:15, and its three Town Centers at 20 s a villager make about 13; the run makes 11, with its third Town Center done 0:20 later than the guide's"
- [x] data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:35 - (text) set the `reason` to exactly: "The build starts the Town Center at the 21 villagers the guide counts at 4:35, but one Town Center making a villager every 20 s has 19 by then and 21 at 5:00, and the run makes its 13th about 8 s late because the Economic Wing takes its food"
- [x] data/aoe4-build-order/README.md:468 - (text) replace the sentence "The one villager wood rate in those notes, 0.60, is listed under a Knights Templar technology." with exactly: "The villager wood rates in those notes, 0.65 to 0.63 in 13.1.4420 and 0.63 to 0.60 in 15.1.6970, are listed for the Knights Templar only." (wrap the lines as the file does)
