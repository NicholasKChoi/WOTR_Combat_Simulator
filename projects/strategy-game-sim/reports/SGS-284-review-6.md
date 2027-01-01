# SGS-284 review

- Branch `sgs-284-fit-gather-and-walk-numbers`, tip `6acc5a58b97e3b318aaf9fc6f363017c987d9d67`, base `origin/main` (e73a982). First full review.
- Result: REQUEST_CHANGES, text only. The fit outcome "no number is fitted" is confirmed independently. Three published exception reasons and one README sentence are wrong or do not explain their miss.

## Fit recomputed independently

I wrote my own script from Scope step 2 (scratch only, not the implementer's) and ran the whole search: 7792 single-number trials for the evidence, then 1939 allowed trials in each of three rounds. **Every figure matches the implementer's report; no mismatch.**

| quantity | mine | report |
|---|---|---|
| calibration sum, old numbers | 13.1667 (1TC 2.5333, 2TC 6.8000, Eco Wing 3.8333) | same |
| holdout sum, old numbers | 15.0333 (Council Hall 3.8333, 3-4 TC 11.2000) | same |
| round 1 winner | sheep walk 4.76, sum 12.2667, evidence `english-2tc`, `abbasid-eco-wing-2tc` | same |
| round 2 winner | gold walk 2.38, sum 11.0333, evidence `english-1tc`, `english-2tc` | same |
| round 3 | no lower sum, stop | same |
| holdout with both | 28.5333 (5.4333 + 23.1000), fails, undo gold walk | same |
| holdout with sheep walk only | 28.5333, fails, undo sheep walk | same |
| holdout with nothing | 15.0333; no number fitted | same |

Trial values the evidence rule allows:

| candidate | allowed | ranges |
|---|---|---|
| base walk | 427 | 0..3.7, 7.7..18.3, 20..34.6, 38.6..52 |
| sheep walk | 423 | 4.76..14.76, 20.36..40.66, 48.26..59.96 |
| gold walk | 569 | 2.38..2.78, 3.68..59.98 |
| sheep drop-off | 227 | 1.9..11.9, 17.5..30 |
| gold drop-off | 293 | 0.8..30 |
| berry, deer, boar, farm, wood, stone (walk and drop-off) | 0 | none |

- Sheep walk 4.76 and sheep drop-off 1.9 tie at 12.2667 in round 1. Candidate order settles it for the walk, as the ticket says.
- Base walk in round 1: 331 values leave a checkpoint unreached and 96 push one out of its default; none passes. This matches the README.
- "Within its default" can be read against the round's start or against the old numbers. I ran both; winners, sums and outcome are identical.

## Blocking findings

1. `data/aoe4-build-order/guides/english-2tc.json:77` - contract (text) - The `villagers-50` reason says "The simulator never idles a Town Center". The code contradicts it: the engine waits when a villager cannot be paid for. In the Eco Wing run the Capital Town Center has 5 food at 2:10 and its 13th villager comes about 8 s late; in the 3-4 TC run villager 14 comes at about 2:55, not 2:40. "Without the pauses" is also not exact here: one of this run's Town Centers makes no villager for the 20 s it researches Textiles (53 villagers at 11:00, 54 without that). The ticket gives the thought in parentheses, not the sentence to publish. Cause `guide-approximate` is right. Facts to keep: after Feudal, the run does not pause as a played game does.
2. `data/aoe4-build-order/guides/abbasid-3-4-tc.json:123` - contract (text) - The `villagers-44` reason does not explain the miss. Adding about 13 to the 29 villagers at 7:15 gives 42, a miss of 2, which is within the default. The exception is needed because the run adds only 11, with its third Town Center done at 7:35, 0:20 after the guide's. A reader is told the guide accounts for all of it. Cause `guide-inconsistent` can stay: the guide accounts for about half. Facts to keep: 15 villagers, 1:25 since 7:15, three Town Centers, 20 s, about 13.
3. `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:35` - contract (text) - The same gap for `second-town-center`. At one villager per 20 s the 21st comes at 5:00, 25 s late, which is within the 30 s default. The miss is 33 s because the Economic Wing takes the food at 2:00 and the 13th villager comes about 8 s late; the 21st then comes at 5:08, when the building starts. (The implementer's Doc claims line "the run has 21 at 5:00" is wrong for the same reason.) Cause `guide-inconsistent` is right for the larger part. Facts to keep: start at 21 villagers, guide's 4:35, 20 s, 19 by then.
4. `data/aoe4-build-order/README.md:468` - contract (text) - "The one villager wood rate in those notes, 0.60, is listed under a Knights Templar technology" is false. At the commit the report names (6ac2091) the notes hold two: 13.1.4420 lists "Base villager wood income reduced from 0.65 to 0.63" on the Knights Templar villager itself, and 15.1.6970 lists 0.63 to 0.60 under that civ's Lumber Preservation. The conclusion (no base rate for these nodes) stands. Facts to keep: villager wood rate, 0.60, Knights Templar.

I applied all four replacement texts in the scratch: the guide unit tests pass (210) and `guide-check` exits 0. They touch no digest, no value and not `summary.json`.

## Exceptions checked against the run and the guide page

I read the guide pages live (aoe4guides API, macromindgg).

| exception | miss, value | verdict |
|---|---|---|
| `english-1tc` feudal | +23 s, 25 | holds. The Abbey takes 119 s with three builders and starts at 2:24 after 84 s short of food and gold |
| `english-2tc` villagers-50 | +3, 3 | cause holds, reason wrong (finding 1) |
| `abbasid-eco-wing-2tc` feudal | -16 s, 20 | holds. Page: wing at 2:10, Feudal 3:56; research is 100 s; the run has 12 villagers at 2:00 |
| `abbasid-eco-wing-2tc` second-town-center | +33 s, 35 | cause holds, reason incomplete (finding 3) |
| `abbasid-3-4-tc` second-town-center | +33 s, 35 | holds. Page: 10 builders, 5:00 to 5:30; 165 s x 3 / 12 = 41 s; the run starts at 5:17 |
| `abbasid-3-4-tc` villagers-44 | -4, 4 | cause holds in part, reason incomplete (finding 2) |
| `abbasid-3-4-tc` villagers-58, villagers-78 | -4, 4 each | hold. From 8:40 the run adds 14 and then 20, as the guide does |

## Acceptance criteria

1. Fit source format and unfitted values: pass. `fitProblems` and its table; the shipped rules give no problem.
2. Sums as shipped against `was`: pass. No fitted number, so no test; the README gives the reason.
3. Evidence test: pass. Not applicable without a fitted number.
4. Guide `build` and `inputs` pinned: pass. Digest test; only `tolerance` lines differ from the base.
5. No enforced checkpoint outside or unreached, no problems: pass.
6. Exception value equals the rounded miss: pass. All three rounding cases are rows.
7. Set-level rules: pass. Count, five slugs with URL and role, two holdouts, an age 3 checkpoint.
8. `summary.json` committed and equal to a fresh result: pass.
9. Report holds the fit record, exceptions and sources; `guide-check` exits 0: pass (I ran it).
10. Floors and cap not below or above the base: pass. Limits equal `production-floors.ts`, which is unchanged.
11. Prebuilt bars and suites: unit pass (I ran them). Acceptance suite `unverified`: this gate does not run it. No rules, engine, page, route or spec changed.
12. Model doc and data README: fail on finding 4 only. "The trip defaults follow the calculator" stays true, since none changed.
13. No invariant regressions: pass.

## Invariants

- A1 holds: no game number enters simulation code; `data/aoe4-build-order/rules/` is unchanged. Test constants equal the shipped data.
- A2 and A3 hold: no engine change.
- spec-checklist items for these paths: no finding. No open question is answered with an invented constant, and nothing out of scope is implemented.

## Tests and mutation record

- `mutation-items.py check` exits 0 against the implementer's report, with a current hash. By reading, the claim rows name assertions that check their claims, and the typed `it.each` rows the script does not list have their own table.
- Pre-existing tests: `data.test.ts` and `simulate-house-gate.test.ts` only import a moved helper; no assertion changed.

## Commands run

- `npx tsc --noEmit` clean; `npm run lint:dup` 0 clones in both runs.
- `npm test`: 156 files passed, 1 skipped; 5210 tests passed, 2 skipped (the live Blob tests, a listed tooling gap).
- `npm run guide-check` exit 0; `npx next build` completes.

## Bot reconciliation

`REPO.md` sets no review bot CLI and no rules file, so there is nothing to reconcile.

## Non-blocking notes

- `docs/aoe4-build-order.md:181`: the rule summary leaves out that a change is also rejected when it leaves a calibration checkpoint unreached or gives a guide a problem. The README names the unreached case. Nothing stated is false.
- The attributes file (aoemods/attrib `b8cce48`) holds the rates and capacities the README says it does, berries 0.66 included. I read it.

## Coverage

- Reviewed all 12 changed files, `compare.ts`, `summary.ts`, `cli-run.ts`, the guide schema and the guide-check acceptance spec.
- UI inspection not run: the diff changes no UI.
- Not verified: that the fandom, liquipedia and other pages were refused to the implementer on that day.

## Required fixes

- [ ] data/aoe4-build-order/guides/english-2tc.json:77 - (text) set the `reason` to exactly: "After Feudal the run's Town Centers pause villagers only for the 20 s one of them researches Textiles, without the other pauses of a played game"
- [ ] data/aoe4-build-order/guides/abbasid-3-4-tc.json:123 - (text) set the `reason` to exactly: "The guide adds 15 villagers in the 1:25 since 7:15, and its three Town Centers at 20 s a villager make about 13; the run makes 11, with its third Town Center done 0:20 later than the guide's"
- [ ] data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:35 - (text) set the `reason` to exactly: "The build starts the Town Center at the 21 villagers the guide counts at 4:35, but one Town Center making a villager every 20 s has 19 by then and 21 at 5:00, and the run makes its 13th about 8 s late because the Economic Wing takes its food"
- [ ] data/aoe4-build-order/README.md:468 - (text) replace the sentence "The one villager wood rate in those notes, 0.60, is listed under a Knights Templar technology." with exactly: "The villager wood rates in those notes, 0.65 to 0.63 in 13.1.4420 and 0.63 to 0.60 in 15.1.6970, are listed for the Knights Templar only." (wrap the lines as the file does)

## Verdict
verdict: REQUEST_CHANGES
tip: 6acc5a58b97e3b318aaf9fc6f363017c987d9d67
text-only: yes
