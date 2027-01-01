# SGS-280 spec-gate report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md`

The five gaps from the last spec-gate run are closed. Three hotspots remain where a wrong implementation passes every criterion. Each needs only one more test case for behavior that Scope already states.

Checked at `origin/main` 2c28757:

- `ticket-lint.py --graph --spec` exits clean.
- The symbols Scope relies on exist: `checkBuildOrder`, `buildOrderCatalog`, `resolveSimInputs`, `buildOrderShape`, `VILLAGER_ID`, `StepTiming.source`, `BuildOrderCatalog.landmarks` and `ageUpTechs`, and `loadGameData`.
- The live guide (`/api/builds/reinDv5vkVX6KUny571E`) is Season 13. Its splits plus builders give 13, 17, 21, 26 and 27 villagers, with 2 on gold at 3:50 and Feudal at 4:00.
- No test found in `lib/` reads `data/aoe4-build-order/guides/`.

## Notes

- `circularityProblems(guide, result)` takes no data, so the age cause needs the catalog from `loadGameData(guide.build.civ)`. That is workable as written.
- Criterion 4 names "`completed` read as `started`" under `building` only. A `tech` row for each `event` value is worth writing.
- No criterion checks that a `build` step with `repeat: 2` satisfies `instance` 2 with no "fewer copies" line.
- Scope requires `autoHouses: false` for `english-1tc`, since the guide lists its houses, but no criterion asserts it. Review should check the JSON.

## Spec gaps

- Acceptance criterion 4 (`villagers`, `gatherers`, `banked` sample choice) - the only named break is for an `at` between samples, and a "last sample strictly before `at`" implementation passes it - every `at` in the listed guides falls on a sample, so that error shifts each of these values one sample early with no test failing - fix: add the case of an `at` that falls exactly on a sample where the value differs from the previous sample; the value at `at` is reported (the design's "at or before"). [mechanical]
- Acceptance criteria 4 and 6 (`building` with a matching step that has no time) - no criterion fails if a null `startedAt` or `completedAt` is counted among the instances - a numeric sort puts null first as 0, so a never-built 2nd instance can report the 1st instance's time and pass instead of `not-reached` - fix: add the case of a `building` checkpoint with two matching `build` steps where only one reaches the event: `instance` 1 reports that step's time and `instance` 2 is `not-reached`. [mechanical]
- Acceptance criteria 7 and 8 (circularity cause after a repeated step) - Scope says to find a step's build entry through `StepTiming.source`, but only the `age` cause is tested after a repeated step - rule 2 and 3 code for `building`, `tech` and `unit` that indexes `result.steps` with the build index reads another step's start and can pass a clock-driven cause - fix: add to criterion 7 the case of a rule 3 break on a `building`, `tech` or `unit` cause listed after a repeated step, where the `result.steps` entry at the cause's build index would not break the rule; it gives a line. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=3
