# SGS-280 implementer report

- Ticket: SGS-280, "Add the guide file format, the guide comparison and circularity check, and the ENG 1TC guide"
- Branch: `sgs-280-guide-format-and-comparison`, two commits on `origin/main` 2c28757: 7b37f51 feat, and a test commit that widens the key checks
- Tip: `df7dabb944badccdea2cbb7e9f49133df1d44139`
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-280-guide-format-and-comparison`
- Own-commit check: skipped as common.md allows. The checkout existed with no `origin/<branch>` ref, and the tip was 2c28757 before and after the call.

## Files touched

- `lib/aoe4-build-order/guides/guide-schema.ts` (new, 76 lines): `guideFileSchema` and its inferred types.
- `lib/aoe4-build-order/guides/guides.ts` (new, 11 lines): `listGuides`.
- `lib/aoe4-build-order/guides/compare.ts` (new, 197 lines): `compareGuide`, `circularityProblems`, `defaultTolerance`, `DEFAULT_TOLERANCES` and the result types.
- `data/aoe4-build-order/guides/english-1tc.json` (new): the ENG 1TC guide.
- `lib/aoe4-build-order/guides/guide-schema.test.ts`, `guides.test.ts`, `compare.test.ts` (new).
- `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md`, `data/aoe4-build-order/README.md`: the docs Scope names.

## The ENG 1TC guide

I read the guide from its API on 2027-01-01. Measured with the current numbers:

| checkpoint | guide | simulated | difference | limit | status |
|---|---|---|---|---|---|
| villagers at 2:20 | 13 | 13 | 0 | 1 | within-default |
| villagers at 3:50 | 17 | 17 | 0 | 1 | within-default |
| gold gatherers at 3:50 | 2 | 2 | 0 | 1 | within-default |
| Feudal | 4:00 | 4:23 | +23 s | 15 s | outside |
| villagers at 5:15 | 21 | 21 | 0 | 2 | within-default |
| villagers at 6:00 | 26 | 24 | -2 | 2 | within-default |
| villagers at 7:00 | 27 | 27 | 0 | 2 | within-default |

- Feudal is outside its limit, which this ticket allows. The design's trial run had 4:22. I set no exception, because none of the three permitted causes explains the miss.
- Every trigger in the build is a villager count, so no step uses a guide time. The guide's count at 5:00 is 19, the same as at 4:00. The archery range therefore carries the 19 trigger and starts when it can be paid for, not at 5:00. This is recorded in `choices`.
- The rally to wood triggers at 12 villagers. That number comes from the guide's "x4" rally to sheep after 8 villagers; it is not a count printed on the 2:20 line. Also in `choices`.
- `autoHouses` is `false`, because the guide lists its two houses.

## Tests

- The three new test files: 119 passed, 0 failed.
- `npm test`: 5114 passed, 2 skipped; 153 files passed, 1 skipped. The one skipped file matches the live Blob store test that `REPO.md` Tooling gaps accepts.
- No acceptance spec was added or edited; no criterion names one.
- No pre-existing test was edited.
- Invariants encoded:
  - Each checkpoint kind reads the right step, tier and sample, including after a repeated step.
  - A limit includes its bound, and the default limit is checked before an exception.
  - No clock time of a guide can set a time it is compared with.
  - Each stored guide file is valid as written, before parsing strips unknown step keys.

## Doc claims

`ARCHITECTURE.md`:
- "`guide-schema.ts` is the schema and types of a published guide's file, `guides.ts` lists the guide files, and `compare.ts` runs a guide's build and measures its checkpoints against the guide, with the default tolerances and the check that no clock time of the guide sets a simulated time it is compared with.": `guide-schema.ts:guideFileSchema`, `guides.ts:listGuides`, `compare.ts:compareGuide`, `DEFAULT_TOLERANCES`, `circularityProblems`.
- "The page does not import them, and the guide builds are not in its prebuilt list.": only the new files import `guides/`; `builds.ts:BUILDS` lists files from `builds/` only.
- "How to add a guide is in the data README.": its Guides section.

`lib/aoe4-build-order/README.md`, "Published guides":
- "Rules for a guide file: Guides in the data README.": same section.
- The three module bullets: `guide-schema.ts:guideFileSchema`, `guides.ts:listGuides`, and in `compare.ts` `compareGuide`, `circularityProblems`, `defaultTolerance`, `DEFAULT_TOLERANCES`, `CheckpointResult`, `GuideComparison`.

`data/aoe4-build-order/README.md`:
- File table, "published build guides the simulator is compared with: a transcribed `BuildOrder`, the guide's checkpoints and its own patch label. Not game data, and not offered on the page": `guide-schema.ts:guideFileSchema`; `builds.ts:BUILDS`.
- "Each file in `guides/` is one published guide, and one import in `lib/aoe4-build-order/guides/guides.ts`.": `guides.ts:GUIDES`; checked by `guides.test.ts:11`.
- "`guideFileSchema` ... defines its fields and rejects unknown ones, and `compareGuide` in `compare.ts` runs the build and measures each checkpoint.": the strict objects in `guide-schema.ts`; `compare.ts:compareGuide`.
- "A guide's build is separate from a prebuilt build of the same guide, which may have added steps and guide times as triggers.": `builds/english-1tc.json` has both.
- Step 1 (`slug`, `url`, `patch`, `readAt`, `role`): `guides.test.ts:13` for the file name and the `build.source` refinement in `guide-schema.ts`. The meaning of `role` is the design's rule.
- Step 2 (transcription rules): the design's `transcribe` rows. No code enforces them, except that `circularityProblems` rejects a `time` trigger on a cause.
- Step 3 ("at least four checkpoints in order of time, exactly one of them the Feudal age"; what `instance` counts): `guide-schema.ts:checkpointsSchema`; `compare.ts:eventTimes`.
- Step 4 (the three circularity cases): `compare.ts:circularityProblems`.
- Step 5 ("The guide tests fail on a file that is not listed, a build that fails its civ's checks and any problem `compareGuide` reports. They do not fail on a checkpoint outside its tolerance."): `guides.test.ts:13`, `:53`, `:57`; the Feudal checkpoint is outside and the tests pass.
- "The default tolerance is 15 s or 1 villager up to and including the guide's Feudal time, and 30 s or 2 villagers after it.": `compare.ts:DEFAULT_TOLERANCES`, `defaultTolerance`.
- The exception paragraph: `guide-schema.ts:toleranceSchema`, `compare.ts:unneededException`, `checkpointResult`. How `value` is rounded and which causes a new guide may use are the design's and ticket's rules, not enforced in code.

Code comments:
- `guide-schema.ts` "In the unit of the checkpoint's kind: seconds or villagers.": `compare.ts:UNITS`.
- `guide-schema.ts` "instance counts only the buildings the build's own steps make, in time order; absent means 1.": `compare.ts:eventTimes` and `measure`.
- `guide-schema.ts` "the build's ids are checked against its civ by compareGuide": `compareGuide` calls `checkBuildOrder`.
- `guide-schema.ts` "The guide's own patch label." and the type comments: the fields they sit on.
- `guides.ts` header and "Returns a copy of the list of guides.": `GUIDES`, `listGuides`.
- `compare.ts` field comments on `CheckpointResult`: `checkpointResult`.
- `compare.ts` "Simulated seconds kept running after the last checkpoint, so a late one is still measured.": `compareGuide`, capped by `SIM_INPUT_BOUNDS.durationSeconds`.
- `compare.ts` "result.steps has every repeat written out, so a timing's build step is at its source, not at its own index.": `repeat.ts:expandRepeats`, `model.ts:StepTiming`.
- `compare.ts` "For an age it is the one step whose completion is the age-up.": `causesOf`.
- `compare.ts` doc comment of `circularityProblems`: its two `clocks` filters inside `causesOf` and the one on `checkpoint.at`.
- `compare.ts` "Copies of one repeated step give the same line.": the line text holds `source`, not the copy.
- `compare.ts` "What a checkpoint names that the civ lacks, or that the build makes too few times to reach it.": `missingProblem`.
- `compare.ts` "throws when the build or an input fails its check": `compareGuide`.
- Test comments: the fixtures they describe, run by the tests below them.

## Pinned outputs

None. The ticket asks for no pinned engine values.

## Mutation checks

`at df7dabb944badccdea2cbb7e9f49133df1d44139 514f94b2d69c0c99`

The breaks ran in the `mutate-SGS-280` scratch, a checkout of the committed branch. It was provisioned with `bash <state dir>/bin/link-node-modules.sh .`. Each break was reset with `git checkout -- <file>` and `git diff --exit-code` before the next. `tree-record.py` on the task checkout printed the same output before and after, with an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.

Most breaks are a working version of the rejected alternative; each break cell says what the code does instead. Lines under "break" are in the unbroken source.

| item | break | failing line |
|---|---|---|
| lib/aoe4-build-order/guides/compare.test.ts:106 | C1: `compare.ts:93`, the age checkpoint takes the first age-up, whatever age it names | compare.test.ts:110 |
| lib/aoe4-build-order/guides/compare.test.ts:110 | C1: `compare.ts:93`, the age checkpoint takes the first age-up, whatever age it names | compare.test.ts:110 |
| lib/aoe4-build-order/guides/compare.test.ts:122 | C15: `compare.ts:120`, a miss equal to the default limit fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:123 | C15: `compare.ts:120`, a miss equal to the default limit fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:124 | C16: `compare.ts:53`, the after-Feudal limits apply at every time | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:125 | C18: `compare.ts:118`, an early or short miss is not a miss: abs is dropped | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:126 | C17: `compare.ts:53`, the after-Feudal limits start at the Feudal time itself | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:127 | C15: `compare.ts:120`, a miss equal to the default limit fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:128 | C19: `compare.ts:120`, a miss one over the default limit passes | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:129 | C20: `compare.ts:90`, simulated seconds are not rounded | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:130 | C21: `compare.ts:90`, simulated seconds are rounded down | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:131 | C15: `compare.ts:120`, a miss equal to the default limit fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:132 | C16: `compare.ts:53`, the after-Feudal limits apply at every time | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:133 | C17: `compare.ts:53`, the after-Feudal limits start at the Feudal time itself | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:134 | C15: `compare.ts:120`, a miss equal to the default limit fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:135 | C19: `compare.ts:120`, a miss one over the default limit passes | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:136 | C22: `compare.ts:121`, a miss equal to the exception fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:137 | C22: `compare.ts:121`, a miss equal to the exception fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:138 | C23: `compare.ts:121`, an exception covers any miss | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:139 | C23: `compare.ts:121`, an exception covers any miss | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:140 | C24: `compare.ts:120`, the exception replaces the default limit | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:142 | C15: `compare.ts:120`, a miss equal to the default limit fails | compare.test.ts:142 |
| lib/aoe4-build-order/guides/compare.test.ts:145 | C25: `compare.ts:116`, a checkpoint not reached is outside | compare.test.ts:150 |
| lib/aoe4-build-order/guides/compare.test.ts:146 | C25: `compare.ts:116`, a checkpoint not reached is outside | compare.test.ts:150 |
| lib/aoe4-build-order/guides/compare.test.ts:147 | C26: `compare.ts:116`, an exception covers a checkpoint not reached | compare.test.ts:150 |
| lib/aoe4-build-order/guides/compare.test.ts:150 | C25: `compare.ts:116`, a checkpoint not reached is outside | compare.test.ts:150 |
| lib/aoe4-build-order/guides/compare.test.ts:153 | C27: `compare.ts:45`, banked gets a villager limit | compare.test.ts:154 |
| lib/aoe4-build-order/guides/compare.test.ts:154 | C27: `compare.ts:45`, banked gets a villager limit | compare.test.ts:154 |
| lib/aoe4-build-order/guides/compare.test.ts:159 | C28: `compare.ts:172`, no line for an unneeded exception | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:160 | C28: `compare.ts:172`, no line for an unneeded exception | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:161 | C29: `compare.ts:163`, no check that the civ has the id | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:162 | C29: `compare.ts:163`, no check that the civ has the id | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:163 | C29: `compare.ts:163`, no check that the civ has the id | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:164 | C30: `compare.ts:165`, no line for something the build never makes | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:165 | C30: `compare.ts:165`, no line for something the build never makes | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:166 | C30: `compare.ts:165`, no line for something the build never makes | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:167 | C31: `compare.ts:167`, no line for too few copies | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:168 | C32: `compare.ts:192`, the circularity lines are left out of problems | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:170 | C28: `compare.ts:172`, no line for an unneeded exception | compare.test.ts:170 |
| lib/aoe4-build-order/guides/compare.test.ts:173 | C34: `compare.ts:164`, a repeated step counts as one copy | compare.test.ts:178 |
| lib/aoe4-build-order/guides/compare.test.ts:174 | C33: `compare.ts:172`, every exception gets the unneeded line | compare.test.ts:178 |
| lib/aoe4-build-order/guides/compare.test.ts:175 | C33: `compare.ts:172`, every exception gets the unneeded line | compare.test.ts:178 |
| lib/aoe4-build-order/guides/compare.test.ts:176 | C34: `compare.ts:164`, a repeated step counts as one copy | compare.test.ts:178 |
| lib/aoe4-build-order/guides/compare.test.ts:178 | C34: `compare.ts:164`, a repeated step counts as one copy | compare.test.ts:178 |
| lib/aoe4-build-order/guides/compare.test.ts:192 | C36: `compare.ts:148`, rule 2 dropped | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:193 | C35: `compare.ts:145`, rule 1 dropped | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:194 | C46b: `compare.ts:132`, a landmark is not a cause of an age | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:195 | C8: `compare.ts:72`, a step is looked up in result.steps by its position in build.steps | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:196 | C36: `compare.ts:148`, rule 2 dropped | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:197 | C37: `compare.ts:147`, only the first matching step counts as a cause | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:198 | C36: `compare.ts:148`, rule 2 dropped | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:199 | C36: `compare.ts:148`, rule 2 dropped | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:200 | C37: `compare.ts:147`, only the first matching step counts as a cause | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:201 | C38: `compare.ts:150`, rule 3 lets a start at exactly the trigger pass | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:202 | C37: `compare.ts:147`, only the first matching step counts as a cause | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:203 | C41: `compare.ts:155`, equal lines are not merged | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:204 | C8: `compare.ts:72`, a step is looked up in result.steps by its position in build.steps | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:205 | C8: `compare.ts:72`, a step is looked up in result.steps by its position in build.steps | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:206 | C8: `compare.ts:72`, a step is looked up in result.steps by its position in build.steps | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:208 | C36: `compare.ts:148`, rule 2 dropped | compare.test.ts:208 |
| lib/aoe4-build-order/guides/compare.test.ts:211 | C46: `compare.ts:132`, age-up research is not a cause of an age | compare.test.ts:213 |
| lib/aoe4-build-order/guides/compare.test.ts:213 | C46: `compare.ts:132`, age-up research is not a cause of an age | compare.test.ts:213 |
| lib/aoe4-build-order/guides/compare.test.ts:216 | C40: `compare.ts:150`, rule 3 reads clocks on later steps too | compare.test.ts:223 |
| lib/aoe4-build-order/guides/compare.test.ts:217 | C44: `compare.ts:148`, rule 2 rejects a cause without a trigger | compare.test.ts:223 |
| lib/aoe4-build-order/guides/compare.test.ts:218 | C42: `compare.ts:150`, rule 3 rejects any earlier clock | compare.test.ts:223 |
| lib/aoe4-build-order/guides/compare.test.ts:219 | C40: `compare.ts:150`, rule 3 reads clocks on later steps too | compare.test.ts:223 |
| lib/aoe4-build-order/guides/compare.test.ts:220 | C43: `compare.ts:147`, a villagers trigger at a villagers checkpoint count is a problem | compare.test.ts:223 |
| lib/aoe4-build-order/guides/compare.test.ts:221 | C39: `compare.ts:150`, rule 3 reads a cause that never starts as starting at 0 | compare.test.ts:223 |
| lib/aoe4-build-order/guides/compare.test.ts:223 | C40: `compare.ts:150`, rule 3 reads clocks on later steps too | compare.test.ts:223 |
| lib/aoe4-build-order/guides/compare.test.ts:226 | C45: `compare.ts:133`, any step completing at the age-up is its cause | compare.test.ts:231 |
| lib/aoe4-build-order/guides/compare.test.ts:231 | C45: `compare.ts:133`, any step completing at the age-up is its cause | compare.test.ts:231 |
| lib/aoe4-build-order/guides/compare.test.ts:236 | C47: `compare.ts:187`, the guide autoHouses is ignored | compare.test.ts:240 |
| lib/aoe4-build-order/guides/compare.test.ts:237 | C48: `compare.ts:187`, autoHouses defaults to false | compare.test.ts:240 |
| lib/aoe4-build-order/guides/compare.test.ts:238 | C47: `compare.ts:187`, the guide autoHouses is ignored | compare.test.ts:240 |
| lib/aoe4-build-order/guides/compare.test.ts:240 | C47: `compare.ts:187`, the guide autoHouses is ignored | compare.test.ts:240 |
| lib/aoe4-build-order/guides/compare.test.ts:243 | C49: `compare.ts:36`, the run ends at the last checkpoint | compare.test.ts:247 |
| lib/aoe4-build-order/guides/compare.test.ts:244 | C49: `compare.ts:36`, the run ends at the last checkpoint | compare.test.ts:247 |
| lib/aoe4-build-order/guides/compare.test.ts:245 | C50: `compare.ts:186`, a run that would pass 3600 s drops the margin instead of ending at 3600 s | compare.test.ts:247 |
| lib/aoe4-build-order/guides/compare.test.ts:247 | C49: `compare.ts:36`, the run ends at the last checkpoint | compare.test.ts:247 |
| lib/aoe4-build-order/guides/compare.test.ts:250 | C49: `compare.ts:36`, the run ends at the last checkpoint | compare.test.ts:251 |
| lib/aoe4-build-order/guides/compare.test.ts:251 | C49: `compare.ts:36`, the run ends at the last checkpoint | compare.test.ts:251 |
| lib/aoe4-build-order/guides/compare.test.ts:254 | C51: `compare.ts:176`, the error does not name the guide | compare.test.ts:255 |
| lib/aoe4-build-order/guides/compare.test.ts:255 | C51: `compare.ts:176`, the error does not name the guide | compare.test.ts:255 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:32 | A5: `guide-schema.ts:40`, equal at values are rejected | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:33 | A1: `guide-schema.ts:58`, inputs is required | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:34 | A2: `guide-schema.ts:51`, an apiUrl id may hold no capital | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:35 | A3: `guide-schema.ts:58`, inputs allows no key | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:36 | A4: `guide-schema.ts:23`, no checkpoint but banked allows a tolerance key | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:37 | A5: `guide-schema.ts:40`, equal at values are rejected | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:38 | A6: `guide-schema.ts:5`, at must be under 3600 | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:40 | A5: `guide-schema.ts:40`, equal at values are rejected | guide-schema.test.ts:40 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:43 | S17: `guide-schema.ts:40`, at may decrease | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:44 | S1: `guide-schema.ts:45`, the guide is not strict | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:45 | S3: `guide-schema.ts:15`, tolerance is not strict | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:46 | S4: `guide-schema.ts:58`, inputs is not strict | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:47 | S5: `guide-schema.ts:63`, the build.source rule is dropped | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:48 | S6: `guide-schema.ts:48`, any url is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:49 | S7: `guide-schema.ts:51`, an apiUrl on any https site is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:50 | S8: `guide-schema.ts:51`, an apiUrl may have an empty id | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:51 | S9: `guide-schema.ts:46`, any slug is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:52 | S10: `guide-schema.ts:55`, any readAt is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:53 | S11: `guide-schema.ts:38`, no minimum of 4 checkpoints | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:54 | S12: `guide-schema.ts:22`, any checkpoint id is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:55 | S13: `guide-schema.ts:39`, checkpoint ids may repeat | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:56 | S14: `guide-schema.ts:22`, at may be fractional | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:57 | S15: `guide-schema.ts:22`, at may be negative | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:58 | S16: `guide-schema.ts:22`, at has no maximum | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:59 | S17: `guide-schema.ts:40`, at may decrease | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:60 | S18: `guide-schema.ts:41`, a guide may have no age 2 | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:61 | S19: `guide-schema.ts:41`, a guide may have two age 2 checkpoints | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:62 | S20: `guide-schema.ts:17`, a tolerance value of 0 is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:63 | S21: `guide-schema.ts:17`, a fractional tolerance value is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:64 | S22: `guide-schema.ts:19`, an empty reason is accepted | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:65 | S23: `guide-schema.ts:33`, banked accepts a tolerance | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:68 | S17: `guide-schema.ts:40`, at may decrease | guide-schema.test.ts:68 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:71 | S2building: `guide-schema.ts:28`, the building checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:72 | S2age: `guide-schema.ts:26`, the age checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:73 | S2building: `guide-schema.ts:28`, the building checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:74 | S2tech: `guide-schema.ts:29`, the tech checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:75 | S2unit: `guide-schema.ts:30`, the unit checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:76 | S2villagers: `guide-schema.ts:31`, the villagers checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:77 | S2gatherers: `guide-schema.ts:32`, the gatherers checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:78 | S2banked: `guide-schema.ts:33`, the banked checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guide-schema.test.ts:82 | S2building: `guide-schema.ts:28`, the building checkpoint is not strict | guide-schema.test.ts:82 |
| lib/aoe4-build-order/guides/guides.test.ts:11 | G1b: `english-1tc.json:2`, the slug differs from the file name | guides.test.ts:13 |
| lib/aoe4-build-order/guides/guides.test.ts:13 | G1b: `english-1tc.json:2`, the slug differs from the file name | guides.test.ts:13 |
| lib/aoe4-build-order/guides/guides.test.ts:16 | G2: `guides.ts:10`, the stored list itself is returned | guides.test.ts:19 |
| lib/aoe4-build-order/guides/guides.test.ts:19 | G2: `guides.ts:10`, the stored list itself is returned | guides.test.ts:19 |
| lib/aoe4-build-order/guides/guides.test.ts:22 | G3: `english-1tc.json:8`, the guide is a holdout | guides.test.ts:24 |
| lib/aoe4-build-order/guides/guides.test.ts:24 | G3: `english-1tc.json:8`, the guide is a holdout | guides.test.ts:24 |
| lib/aoe4-build-order/guides/guides.test.ts:37 | G4: `compare.ts:93`, an age checkpoint reads the next age up, which the run never reaches | guides.test.ts:37 |
| lib/aoe4-build-order/guides/guides.test.ts:46 | G5: `guide-schema.ts:63, english-1tc.json:12`, build.source differs from url, with the schema rule dropped so the file still parses | guides.test.ts:48 |
| lib/aoe4-build-order/guides/guides.test.ts:48 | G5: `guide-schema.ts:63, english-1tc.json:12`, build.source differs from url, with the schema rule dropped so the file still parses | guides.test.ts:48 |
| lib/aoe4-build-order/guides/guides.test.ts:51 | G6: `english-1tc.json:19`, a misspelled step key in the file | guides.test.ts:53 |
| lib/aoe4-build-order/guides/guides.test.ts:53 | G6: `english-1tc.json:19`, a misspelled step key in the file | guides.test.ts:53 |
| lib/aoe4-build-order/guides/guides.test.ts:56 | G7: `english-1tc.json:34`, a time trigger at the Feudal time in the file | guides.test.ts:57 |
| lib/aoe4-build-order/guides/guides.test.ts:57 | G7: `english-1tc.json:34`, a time trigger at the Feudal time in the file | guides.test.ts:57 |
| claim lib/aoe4-build-order/guides/compare.test.ts:153 only reported, with no tolerance | C27: `compare.ts:45`, banked gets a villager limit | compare.test.ts:154 |
| claim lib/aoe4-build-order/guides/compare.test.ts:211 age-up research causes an age | C46: `compare.ts:132`, age-up research is not a cause of an age | compare.test.ts:213 |
| claim lib/aoe4-build-order/guides/compare.test.ts:226 an unrelated step at the same instant is not a cause | C45: `compare.ts:133`, any step completing at the age-up is its cause | compare.test.ts:231 |
| claim lib/aoe4-build-order/guides/compare.test.ts:250 reached after the last checkpoint time | C49: `compare.ts:36`, the run ends at the last checkpoint | compare.test.ts:251 |
| claim lib/aoe4-build-order/guides/compare.test.ts:254 names the guide | C51: `compare.ts:176`, the error does not name the guide | compare.test.ts:255 |
| claim lib/aoe4-build-order/guides/compare.test.ts:254 names the issue | C52: `compare.ts:176`, the error does not name the issue | compare.test.ts:255 |
| claim lib/aoe4-build-order/guides/guides.test.ts:11 every file | G1c: `guides.ts:6`, no guide is listed | guides.test.ts:13 |
| claim lib/aoe4-build-order/guides/guides.test.ts:11 once | G1: `guides.ts:6`, a guide is listed twice | guides.test.ts:13 |
| claim lib/aoe4-build-order/guides/guides.test.ts:11 under its slug | G1b: `english-1tc.json:2`, the slug differs from the file name | guides.test.ts:13 |
| claim lib/aoe4-build-order/guides/guides.test.ts:16 a fresh array | G2: `guides.ts:10`, the stored list itself is returned | guides.test.ts:19 |
| claim lib/aoe4-build-order/guides/guides.test.ts:22 is a calibration guide | G3: `english-1tc.json:8`, the guide is a holdout | guides.test.ts:24 |
| claim lib/aoe4-build-order/guides/guides.test.ts:22 has the listed checkpoints | G3b: `english-1tc.json:42`, the gold checkpoint expects 3 gatherers | guides.test.ts:24 |
| claim lib/aoe4-build-order/guides/guides.test.ts:22 reaches Feudal | G4: `compare.ts:93`, an age checkpoint reads the next age up, which the run never reaches | guides.test.ts:37 |
| claim lib/aoe4-build-order/guides/guides.test.ts:46 url is the source | G5: `guide-schema.ts:63, english-1tc.json:12`, build.source differs from url, with the schema rule dropped so the file still parses | guides.test.ts:48 |
| claim lib/aoe4-build-order/guides/guides.test.ts:51 a build its civ can play | G6b: `english-1tc.json:32`, a building the civ lacks in the file | guides.test.ts:53 |
| claim lib/aoe4-build-order/guides/guides.test.ts:51 no key the format lacks | G6: `english-1tc.json:19`, a misspelled step key in the file | guides.test.ts:53 |
| claim lib/aoe4-build-order/guides/guides.test.ts:56 free of problems | G7: `english-1tc.json:34`, a time trigger at the Feudal time in the file | guides.test.ts:57 |

`mutation-items.py` does not list the rows of the `KIND_ROWS` object, so they are here:

| row | break | failing line |
|---|---|---|
| compare.test.ts:85 age: the age it names | C1: `compare.ts:93`, the age checkpoint takes the first age-up, whatever age it names | compare.test.ts:110 |
| compare.test.ts:86 building started | C2: `compare.ts:76`, every event is read as completed | compare.test.ts:110 |
| compare.test.ts:87 building completed | C3: `compare.ts:76`, every event is read as started | compare.test.ts:110 |
| compare.test.ts:88 building: instance 2 in time order | C4: `compare.ts:79`, instances in list order: the sort is dropped | compare.test.ts:110 |
| compare.test.ts:89 building: a starting building does not count | C5: `compare.ts:75, compare.ts:79, compare.ts:183`, starting buildings count as instances at 0 s | compare.test.ts:110 |
| compare.test.ts:90 building: an auto-house does not count | C6: `compare.ts:75, compare.ts:77, compare.ts:191`, auto-houses count as instances: every completion the engine reports is read | compare.test.ts:110 |
| compare.test.ts:91 building: instance 1 is the one step that reaches the event | C7: `compare.ts:78`, a step that never reaches the event counts as an instance | compare.test.ts:110 |
| compare.test.ts:92 building: after a repeated step | C8: `compare.ts:72`, a step is looked up in result.steps by its position in build.steps | compare.test.ts:110 |
| compare.test.ts:93 tech started: after a repeated step | C8: `compare.ts:72`, a step is looked up in result.steps by its position in build.steps | compare.test.ts:110 |
| compare.test.ts:94 tech completed: after a repeated step | C8: `compare.ts:72`, a step is looked up in result.steps by its position in build.steps | compare.test.ts:110 |
| compare.test.ts:95 unit: made at the lower tier | C9: `compare.ts:85`, unit counts the last tier only | compare.test.ts:110 |
| compare.test.ts:96 unit: made at both tiers | C10: `compare.ts:85`, unit counts the first tier only | compare.test.ts:110 |
| compare.test.ts:97 villagers: between samples | C11: `compare.ts:89`, the first sample at or after `at` is read | compare.test.ts:110 |
| compare.test.ts:98 villagers: on a sample | C12: `compare.ts:89`, the sample before `at` is read when `at` is on a sample | compare.test.ts:110 |
| compare.test.ts:99 gatherers: between samples | C11: `compare.ts:89`, the first sample at or after `at` is read | compare.test.ts:110 |
| compare.test.ts:100 gatherers: on a sample | C12: `compare.ts:89`, the sample before `at` is read when `at` is on a sample | compare.test.ts:110 |
| compare.test.ts:101 banked: between samples | C11: `compare.ts:89`, the first sample at or after `at` is read | compare.test.ts:110 |
| compare.test.ts:102 banked: on a sample | C12: `compare.ts:89`, the sample before `at` is read when `at` is on a sample | compare.test.ts:110 |

## Codegen, build, lint

- Codegen: none is configured.
- Build (`link-node-modules.sh` then `npx next build`): passed.
- Lint (`npx tsc --noEmit && npm run lint:dup`): passed, 0 clones in both configs.
- Node is 24.24.0 after `shellSetup`, which matches `engines`.

## Invariant check

- A1: no game number is in the new code. The tolerances, the 300 s margin and the 3600 s bound on `at` are comparison settings.
- A2: the engine is unchanged.
- A3: `compareGuide` reads no clock and no randomness, and the engine it calls is unchanged.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds

- `guides.test.ts`: a slug that differs from its file name stopped the whole test file while it loaded, so the listing test never reported it. Each guide file is now read inside its tests, and the listing test fails on that case (break G1b).

## Notes for review

- `circularityProblems(guide, result)` takes no game data, as the design fixes its signature. It reads landmark and age-up ids from `civCatalog(result.civ)`, the shipped data.
- `readAt` must also be a real calendar date, slightly stricter than `YYYY-MM-DD`.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: df7dabb944badccdea2cbb7e9f49133df1d44139
