# SGS-280: Add the guide file format, the guide comparison and circularity check, and the ENG 1TC guide

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M21
- **Priority**: medium
- **Risk**: high
- **Invariants**: A1, A2, A3 (AoE4 Build Order Simulator)
- **Unverified assumptions**: none
- **LOC estimate**: 290 (new `guides/guide-schema.ts` ~90, `guides/compare.ts` ~185, `guides/guides.ts` ~15; tests and the guide JSON excluded). Over 250, so `high`.
- **Depends on**: none
- **On merge**: none
- **Source**: milestone criteria M21.1, M21.2, M21.3; design/M21.md (Modules, Contracts, Layouts, Behavior rules)

## Context

The simulator is to be checked against published build guides, and today no guide file or comparison exists: the only accuracy check is the Eco Wing Feudal check in `lib/aoe4-build-order/builds.test.ts`. A comparison is only evidence if the guide's clock times cannot feed back into the simulated times, so the circularity check ships with it.

## Scope

New directory `lib/aoe4-build-order/guides/`. Names, fields and rules are those of design/M21.md "Contracts" and "Behavior rules" (the `transcribe`, `circularity`, `compare` and `exception` rows). `model.ts`, `schema.ts`, `simulate.ts`, `builds.ts`, routes and the page do not change.

**`guide-schema.ts`** (new): `guideFileSchema` (zod) and the inferred types `Guide`, `Checkpoint`, `CheckpointKind`, `CheckpointTolerance`, `ExceptionCause`, `GuideRole`.
- The guide, each checkpoint kind, `tolerance` and `inputs` are strict. `build` uses `buildOrderShape` from `../schema`.
- Cross-field rules are refinements: `build.source` equals `url`; `url` starts with `https://`; `apiUrl`, when present, is `https://aoe4guides.com/api/builds/<id>`; `slug` is kebab-case; `readAt` is `YYYY-MM-DD`; at least 4 checkpoints; checkpoint ids kebab-case and unique; `at` an integer 0..3600 that never decreases (equal values are allowed); exactly one checkpoint of kind `age` with `age` 2; `tolerance.value` a positive integer and `reason` non-empty; no `tolerance` on `banked`.

**`guides.ts`** (new): `listGuides(): Guide[]`, one import per guide file, each parsed with `guideFileSchema`, returned as a fresh array (as `listBuilds` in `../builds.ts` does).

**`compare.ts`** (new): `compareGuide(guide, data)`, `circularityProblems(guide, result)`, `defaultTolerance(guide, checkpoint)`, `DEFAULT_TOLERANCES`, `CheckpointResult`, `GuideComparison`.
- `compareGuide` checks the build with `checkBuildOrder` and `buildOrderCatalog(data)`, resolves `guide.inputs` plus `durationSeconds` (the largest `at` + 300, held to 60..3600) with `resolveSimInputs`, and runs `simulateBuildOrder`. A build or input that fails its check throws an error naming the guide and the issue.
- Measured values follow the kind table under "Contracts". `result.steps` is the order after repeats: find a step's build entry through `StepTiming.source`, never `step`. Use `VILLAGER_ID` from `../engine-common`; starting villagers are not in `unitsProduced`.
- `defaultTolerance` returns the limit in the checkpoint's unit (seconds or villagers) and `null` for `banked`. `CheckpointResult.tolerance` is the limit that applies: the exception's `value` when the checkpoint has one, else the default. The default is checked first: a miss within it is `within-default` even when the exception's `value` is smaller.
- `GuideComparison.problems` holds the `circularityProblems` lines, one line per exception whose miss is within the default, and one per checkpoint naming a building, tech or unit the civ lacks or the build never makes (including fewer `build` copies than `instance`). Each line names the checkpoint id.
- Circularity: the step that causes an `age` checkpoint is the landmark `build` or age-up `research` step whose `completedAt` equals `reachedAt` (`BuildOrderCatalog.landmarks` and `ageUpTechs`). For a `building`, `tech` or `unit` checkpoint every `build` step of that building, `research` step of that tech or `produce` step of that unit counts as a cause, whatever the checkpoint's `instance` or `count`, so the cause does not depend on list or start order. Rules 2 and 3 apply to each cause on its own; rule 3 skips one that never starts. `checkBuildOrder` rejects a `time` trigger on a reaction step, so the design's "non-reaction" wording in rule 3 needs no code of its own.

**`data/aoe4-build-order/guides/english-1tc.json`**: a new transcription of https://aoe4guides.com/builds/reinDv5vkVX6KUny571E (`apiUrl` `https://aoe4guides.com/api/builds/reinDv5vkVX6KUny571E`; Node's `fetch` needs `NODE_USE_ENV_PROXY=1` here).
- `slug` `english-1tc`, `role` `calibration`, `patch` `Season 13`, `readAt` the day it is read.
- Checkpoints (design "Layouts"): villagers 13 at 2:20 and 17 at 3:50; gold 2 gatherers at 3:50; Feudal at 4:00; villagers 21 at 5:15, 26 at 6:00, 27 at 7:00. The guide's 4 and 8 wood counts are not checkpoints, because they do not follow from its own rally steps.
- Copy every step of the live guide and follow the `transcribe` rules. The prebuilt `builds/english-1tc.json` has added steps and guide times as triggers, so it is not reused. No `time` trigger may equal a checkpoint's `at`, which rules out several of the guide's own times.
- `autoHouses: false` when the guide lists its houses. Omitted steps go in `notExpressed`, forced changes in `choices`.
- Only `older-patch`, `guide-inconsistent` and `not-expressible` exceptions may be set. The build is not adjusted to bring a checkpoint closer, and no checkpoint has to be within tolerance in this ticket.

**Tests**: `guides/guide-schema.test.ts`, `guides/guides.test.ts` (loops over `listGuides()`, so a later guide needs no test edit; its directory check skips `summary.json`; it also reads each file's raw JSON, because `buildOrderShape` strips unknown step keys before `listGuides()` returns) and `guides/compare.test.ts` (small inline guides on real game data). Existing tests are unaffected: the search found none that reads `data/aoe4-build-order/guides/` or pins a module list this adds to.

**Docs**:
- `lib/aoe4-build-order/README.md` "Module map": lacks the `guides/` modules.
- `ARCHITECTURE.md` module table: no row for the guide comparison.
- `data/aoe4-build-order/README.md`: the file table lacks `guides/<slug>.json`, and nothing says how to add a guide (the file, its line in `guides.ts`, the transcription and circularity rules, which exceptions may be set with a guide).

**Out of scope:** the other four guides; the `guide-check` command, report and `summary.json`; any change to game numbers, trip or walk seconds, or the engine; the strict tolerance test and the set-level rules (guide count, the five URLs, holdout count, a guide reaching Castle); the accuracy section on the page.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `guideFileSchema` accepts a valid guide, and a table of tests shows it rejects each break of the rules listed under `guide-schema.ts` in Scope, including an unknown key on the guide, a checkpoint, `tolerance` and `inputs`; two checkpoints with equal `at` are accepted.
- [ ] (respec 1) Every `.json` file in `data/aoe4-build-order/guides/` other than `summary.json` is in `listGuides()` exactly once with its file name equal to its `slug`. For every listed guide, `build.source` equals `url`, `checkBuildOrder` on its civ's catalog passes for the `build` value read from the raw JSON file, before `guideFileSchema` parses it, and returns an order equal to that raw value (so a misspelled step key in the file fails), and `compareGuide` reports no problems.
- [ ] `listGuides()` includes `english-1tc` as a calibration guide with the seven checkpoints listed in Scope, and `compareGuide` reaches its Feudal checkpoint.
- [ ] (respec 2) Each checkpoint kind reports the guide value, the simulated value and `simValue - guideValue` as the design's kind table states, with tests that fail for these breaks: `building` instance 2 read in list order instead of time order, or `completed` read as `started`; a starting building or an auto-house counted as an instance; a matching `build` step that never reaches the event counted as an instance (with two matching steps of which only one reaches it, `instance` 1 reports that step's time and `instance` 2 is `not-reached`); a `building` or `tech` step listed after a repeated step looked up in `result.steps` by its position in `build.steps`; `unit` counting one tier only; `villagers` leaving out the starting villagers; `villagers`, `gatherers` or `banked` read at the first sample after an `at` that falls between samples, or at the sample before an `at` that falls on a sample where the value changes (the value at `at` is reported).
- [ ] Simulated seconds are rounded to whole seconds before the difference. A miss equal to the limit passes and one beyond it fails. The limit is 15 s or 1 villager for `at` up to and including the guide's `age` 2 `at`, and 30 s or 2 villagers after it; tests cover a checkpoint at exactly that `at` and one after it.
- [ ] (respec 1) Statuses: `within-default`, also when an exception's `value` is below the miss; `within-exception` when the miss is over the default and within the exception's `value`; `outside` when it is over the default and over the exception's `value` if there is one, in either direction; `not-reached` with null `simValue` and `difference`, even with an exception; `reported` with a null tolerance for `banked`. The result's `tolerance` is the exception's `value` when the checkpoint has one, else the default.
- [ ] (respec 1) The `problems` that `compareGuide` returns has a line naming the checkpoint id for: an exception whose miss is within the default; an unknown building, tech or unit; a building, tech or unit the build never makes; fewer `build` copies than the checkpoint's `instance`; a guide that breaks a circularity rule and has no other problem.
- [ ] (respec 1) `circularityProblems` returns a line naming the checkpoint id for each rule broken alone, and none for the corrected guide: (1) a `time` trigger equal to any checkpoint's `at`; (2) a `time` trigger on the step that causes an `age` (landmark and age-up research), `building`, `tech` or `unit` checkpoint; (3) that step starting no later than a `time` trigger on a step before it in the list, including a start at exactly that trigger's `seconds`. A cause that starts after every earlier `time` trigger, a `time` trigger on a step listed after the cause, and a `villagers` trigger at a `villagers` checkpoint's count give no line; a cause that never starts gives no rule 3 line and no throw.
- [ ] (respec 1) Every matching step counts as a cause: a `time` trigger on the second of two `produce` steps of a `unit` checkpoint's unit gives a line, and so does one on a `build` step that is not the first in the list for a `building` checkpoint with `instance` 2. Rule 3 gives a line when only the later-listed of two matching steps breaks it.
- [ ] (respec 2) The causing step of an `age` checkpoint is found in a build where a repeated step precedes it, and an unrelated step completing at the same instant as the age-up is not taken as its cause. A rule 3 break on a `building`, `tech` or `unit` cause listed after a repeated step gives a line, in a build where the `result.steps` entry at the cause's position in `build.steps` would not break the rule.
- [ ] (respec 1) `compareGuide` applies the guide's `autoHouses`, and runs for the largest `at` + 300 s, at most 3600 s: a checkpoint reached after the largest `at` but inside that margin reports its time, and a largest `at` near 3600 does not throw. A guide whose build fails its catalog check throws an error naming the guide.
- [ ] The library README, `ARCHITECTURE.md` and the data README describe the guide modules, the guide files and how to add one, as listed under Docs in Scope.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2027-01-01

- Underspecified: which `build` step causes a `building` checkpoint. Several criteria also could not fail or missed a case Scope states: a stripped step key, circularity lines in `problems`, an equal-time start, a second cause.
- Changed: every matching step is a cause. The build check reads the raw file. The missing cases are named. The reaction-step case, which no valid build can contain, and the unreachable 60 s bound are gone from the criteria. The status order and the reported `tolerance` are stated.
- Existing branch work: none, no branch exists.

## Re-spec 2 - 2027-01-01

- Underspecified: three behaviors Scope states had no test case that a wrong implementation would fail: the sample taken when `at` falls on one, a `building` step that never reaches its event, and step lookup after a repeated step outside the `age` cause.
- Changed: the checkpoint-kind and causing-step criteria name those cases, including the measured `building` and `tech` values after a repeated step.
- Existing branch work: none, no branch exists.

## Rework 1 - 2027-01-01 (review)
Source: reports/SGS-280-review-8.md; passed tips: none; bounced tip: df7dabb944badccdea2cbb7e9f49133df1d44139

### Required fixes
- [x] lib/aoe4-build-order/guides/guide-schema.ts:5 - Replace the literal with `const MAX_AT_SECONDS = SIM_INPUT_BOUNDS.durationSeconds.max;` and import `SIM_INPUT_BOUNDS` from `../schema` beside `buildOrderShape`. Keep the 3600 and 3601 test rows as they are.
