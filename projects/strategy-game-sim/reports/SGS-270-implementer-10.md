# SGS-270 implementer report 10 (Rework 2, acceptance-test)

- Ticket: SGS-270 (Feature, risk high), Abbasid CivRules: Golden Age tiers, Administration Wing boost, orchard, `constructionModifier`
- Branch: `sgs-270-golden-age-orchard`. It holds f0b170b (acceptance-test's new spec) plus two commits from this pass: a845267 (the Rework 2 fix) and 5fd8a63 (the mutation-rule fixes to the new spec).
- Tip: 5fd8a639ace0abe64073eb5c4694cdb0640b124c
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-270-golden-age-orchard
- Checkout call: `checkout.sh task` printed `reused ... f0b170bc139562546ca61078c3b44e494a8565b9`. The checkout had no `origin/sgs-270-golden-age-orchard` ref before the call, so the own-commit check was skipped (common.md Checkouts, Skips). The tip did not move.
- Prerequisites: node 24 via `commands.shellSetup`, which matches `engines`. Chromium comes from `npm run acceptance:setup`.

## Rework 2 Required fixes

- [x] acceptance/aoe4-abbasid-documented-api.spec.ts:48 - The note assertion no longer requires a note for every age-up tech.
  - The spec reads the boost tech id (`goldenAge.boostedBy`) from `data/aoe4-build-order/rules/abbasid.json`, so `administration-wing` is not written into the test.
  - For that tech it asserts that the research step has no notes. For each other wing it asserts that the step's notes are exactly that tech's one note: `expect(notedTechs).toEqual(tech === GOLDEN_AGE_BOOST_ID ? [] : [tech])`, now at line 53.
  - The 200 status check and the `SimulationResult` schema validation still run for every wing.
  - "the data holds age-up technologies" now also asserts that the boost tech is one of the age-up techs (line 41). Without this, a renamed id would quietly skip the no-note case.
  - The box is ticked in the ticket.

## Further edits to acceptance-test's spec (mutation rule)

`mutation-items.sh` lists every item of the new `acceptance/aoe4-abbasid-golden-age.spec.ts`, so this report's table covers that spec too. Two of its test names made claims that no break could fail, so I fixed them:

- **`:73` renamed.** "houses and farms are not counted" is now "houses are not counted". The test builds houses and no farm, so no change to how farms are counted could fail it. The farm case stays covered by the unit test `golden-age.test.ts:94`, whose `count-farm` break fails line 101.
- **`:90` assertion added (line 96).** "a share above 1 is still an out-of-range input issue" did not check the issue code, so a break that changed the code to `invalid` still passed. The new assertion `expect(body.issues.map((issue) => issue.code)).toEqual(['out-of-range'])` pins it.

## Files touched

- `acceptance/aoe4-abbasid-documented-api.spec.ts`: reads the boost tech id from the Abbasid rules file. It expects no note for that tech's step and exactly one note for each other wing's step. It also checks that the boost tech is an age-up tech.
- `acceptance/aoe4-abbasid-golden-age.spec.ts`: one test renamed, and one issue-code assertion added.
- Ticket `SGS-270-golden-age-orchard.md`: the Rework 2 box is ticked.

## Tests run

| What | Command (one `run.sh` call each, setup first) | Result |
|---|---|---|
| Documented-API spec alone, at the fix | `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 540 npx playwright test acceptance/aoe4-abbasid-documented-api.spec.ts --reporter=line` | 7 passed, 0 failed, 0 skipped |
| Golden-age spec alone, after its edits | the same command with `acceptance/aoe4-abbasid-golden-age.spec.ts` | 10 passed, 0 failed, 0 skipped |
| Typecheck and duplication check | `npx tsc --noEmit && npm run lint:dup` | clean, 0 clones |
| Full unit suite, at 5fd8a63 | `npm test` | 138 files passed, 1 skipped; 4503 tests passed, 2 skipped |

- The 2 skipped unit tests are the `blob-build-store.live.test.ts` skips that REPO.md Tooling gaps lists.
- Invariants the edited specs encode:
  - The tech the Golden Age boost reads is classified `supported` and gets no research note.
  - Every other wing keeps exactly one note.
  - An influence share above 1 is a 400 response whose only issue has the `out-of-range` code.

## Pre-existing tests edited

- `acceptance/aoe4-abbasid-documented-api.spec.ts`, "every Abbasid age-up technology > researching ${tech} answers 200 and validates":
  - What changed: the note assertion went from `toContainEqual([step, tech])` for every wing to "no note" for the boost tech and "exactly `[tech]`" for each other wing.
  - Rule that allowed it: the ticket's Existing tests rule. A test of changed behavior gets the new expected value, and this file is one of the Abbasid acceptance specs that rule names. Rework 2 asked for this fix.
- `acceptance/aoe4-abbasid-documented-api.spec.ts`, "the data holds age-up technologies":
  - What changed: one assertion added (line 41).
  - Rule that allowed it: the same rule, since the test guards the changed case.
- `acceptance/aoe4-abbasid-golden-age.spec.ts` (acceptance-test's spec on this branch, not on the base): the rename at `:73` and the assertion at `:96`.
  - Rule that allowed it: the mutation rule. A claim no break can fail is removed from the name or gets an assertion that checks it.

## Doc claims

- `acceptance/aoe4-abbasid-documented-api.spec.ts:18` comment: "The Golden Age models the boost tech's effect, so its research step gets no note."
  - True per `effects.ts:classifyTechnology` line 69. When `data.civData.goldenAge?.boostedBy === entry.baseId`, the tech is `supported`, and `research.ts:researchNotes` adds no note for a supported tech.
  - Shown by the `d53-adminnote` break below.

## Pinned outputs

None.

## Mutation checks

Built from `at 5fd8a639ace0abe64073eb5c4694cdb0640b124c a467fbfeb927afd3`, the run of `mutation-items.sh <task checkout> origin/main`.

**Rows carried from earlier reports.** The `lib/` and `acceptance/aoe4-abbasid-wing-age-up.spec.ts` items keep the lines and text they had in reports 5 and 7, and their rows stand there. This pass changed none of those files.

**Rows run in this pass.** These cover:
- every item in `acceptance/aoe4-abbasid-documented-api.spec.ts`;
- every item in `acceptance/aoe4-abbasid-golden-age.spec.ts`;
- one claim row per claim in each `test` item's name.

**How the breaks ran.**
- Scratch: `mutate-SGS-270`, created with `checkout.sh scratch ... mutate-SGS-270 sgs-270-golden-age-orchard sgs-270-golden-age-orchard` at 5fd8a63.
- No state was copied in, because the task checkout's status listing was empty.
- Provisioning: every run was one `run.sh <scratch>` command, `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && timeout 300 npx playwright test <spec> --reporter=line`. `codegen` is unset.
- Driver: `/tmp/claude-1000/implementer-SGS-270/mut.py`. For each break it applied the change, ran the spec, printed each failing test and its failing `spec.ts` line, then ran `git checkout -- <file>` and checked `git diff --exit-code`. The diff was clean after every break.

**Tree records.** Taken with `tree-record.sh` on the task checkout before the scratch was created and after it was removed. The status listing was empty both times, and the hash was `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.

Break key (file and change; "alt" marks a rejected alternative written as a working implementation):
- d41-boostid: `rules/abbasid.json` `boostedBy` changed to `administration-wing-1`
- d53-adminnote: `effects.ts` drop `|| data.civData.goldenAge?.boostedBy === entry.baseId` (alt: the boost tech gets the unmodeled note as before)
- d53-nonotes: `research.ts` the `tech-effect-ignored` note pushed into a throwaway array (alt: no age-up tech gets a note)
- g28-throw: `abbasid-rules.ts` `constructionModifier` returns 0 (the run throws, so the response is not 200)
- g36-waiting: `gatherRateModifier` returns `ratePerSecond * 0.001`
- g37-notreached: `simulate.ts:finalStatus` `armedAt === null` changed to `completedAt !== null`
- g39-gatherers: `simulate.ts` gatherer samples push 0
- g56-nogather: `gatherRateModifier` returns the rate unchanged
- g57-boostalways: `const boost = goldenAge.boost` (alt: boost before the research)
- g63-round: `Math.floor` changed to `Math.round` (alt: rounding instead of flooring)
- g63-early: `reachedRate` uses `points >= tier.buildings - 1`
- g70-nohow: the House of Wisdom check changed to `if (false)`
- g76-house: the count loop also counts `house` (alt: houses counted)
- g85-noboost: boost always 1
- g86-boostwhole: `return rate * boost` (alt: the boost multiplies the whole rate)
- g87-boostnotier: with no tier reached, return the boost once researched
- g93-bound: `schema.ts` `influenceCoverage: bound(0, 2, false)`
- g95-noname: `schema.ts:keyedRecord` issue path drops the key
- g96-code: `schema.ts:inputNumber` code `out-of-range` changed to `invalid`
- g-anybuilding: `abbasid-rules.ts` drop `ctx.baseId !== MILL_ID ||` (any building adds the orchard)
- g-nodepleted: `depletion.ts:depletionResults` reports `depletedAt: null`
- g-noamount: drop `berry.amount += food`
- g-noremaining: drop `berry.remaining += food`
- g-everymill: drop `|| ctx.instance !== 1` (alt: every mill adds the food)
- g-unlimited: null amounts read as 0, so an unlimited stock becomes finite (alt)
- g-topup: drop `|| berry.remaining === 0` (alt: a run-out stock is topped up)
- g-late: `depletionResults` reports `depletedAt + 1000`

| item | break | failing assertion |
|---|---|---|
| acceptance/aoe4-abbasid-documented-api.spec.ts:41 | d41-boostid | acceptance/aoe4-abbasid-documented-api.spec.ts:41 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:53 | d53-adminnote (alt: the boost tech noted) | acceptance/aoe4-abbasid-documented-api.spec.ts:53 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:53 | d53-nonotes (alt: no wing noted; fails for culture, economic, military) | acceptance/aoe4-abbasid-documented-api.spec.ts:53 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:28 | g28-throw | acceptance/aoe4-abbasid-golden-age.spec.ts:28 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:36 | g36-waiting | acceptance/aoe4-abbasid-golden-age.spec.ts:36 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:37 | g37-notreached | acceptance/aoe4-abbasid-golden-age.spec.ts:37 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:39 | g39-gatherers | acceptance/aoe4-abbasid-golden-age.spec.ts:39 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:53 | g56-nogather | acceptance/aoe4-abbasid-golden-age.spec.ts:56 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:53 the first tier raises the wood rate per villager | g56-nogather | acceptance/aoe4-abbasid-golden-age.spec.ts:56 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:53 by at most its gather rate | g57-boostalways | acceptance/aoe4-abbasid-golden-age.spec.ts:57 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:56 | g56-nogather | acceptance/aoe4-abbasid-golden-age.spec.ts:56 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:57 | g57-boostalways | acceptance/aoe4-abbasid-golden-age.spec.ts:57 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:60 | g63-round (alt: rounding) | acceptance/aoe4-abbasid-golden-age.spec.ts:63 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:60 a share of 0.5 floors 19 counted buildings to 9 points | g63-round (alt: rounding to 10) | acceptance/aoe4-abbasid-golden-age.spec.ts:63 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:60 below the first tier | g63-early | acceptance/aoe4-abbasid-golden-age.spec.ts:63 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:63 | g63-round | acceptance/aoe4-abbasid-golden-age.spec.ts:63 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:64 | g56-nogather | acceptance/aoe4-abbasid-golden-age.spec.ts:64 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:67 | g70-nohow | acceptance/aoe4-abbasid-golden-age.spec.ts:70 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:67 no tier applies without a House of Wisdom | g70-nohow | acceptance/aoe4-abbasid-golden-age.spec.ts:70 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:67 however many buildings are counted | g70-nohow (20 counted buildings, above tier 1) | acceptance/aoe4-abbasid-golden-age.spec.ts:70 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:70 | g70-nohow | acceptance/aoe4-abbasid-golden-age.spec.ts:70 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:73 | g76-house (alt: houses counted) | acceptance/aoe4-abbasid-golden-age.spec.ts:76 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:73 houses are not counted | g76-house | acceptance/aoe4-abbasid-golden-age.spec.ts:76 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:76 | g76-house | acceptance/aoe4-abbasid-golden-age.spec.ts:76 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:79 | g86-boostwhole | acceptance/aoe4-abbasid-golden-age.spec.ts:86 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:79 the Administration Wing raises only the bonus part of the rate | g86-boostwhole (alt: boost on the whole rate) | acceptance/aoe4-abbasid-golden-age.spec.ts:86 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:79 from its research | g57-boostalways (alt: boost before the research) | acceptance/aoe4-abbasid-golden-age.spec.ts:85 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:85 | g85-noboost | acceptance/aoe4-abbasid-golden-age.spec.ts:85 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:86 | g86-boostwhole | acceptance/aoe4-abbasid-golden-age.spec.ts:86 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:87 | g87-boostnotier | acceptance/aoe4-abbasid-golden-age.spec.ts:87 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:90 | g93-bound | acceptance/aoe4-abbasid-golden-age.spec.ts:93 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:90 a share above 1 is rejected | g93-bound | acceptance/aoe4-abbasid-golden-age.spec.ts:93 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:90 as an out-of-range input issue | g96-code | acceptance/aoe4-abbasid-golden-age.spec.ts:96 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:93 | g93-bound | acceptance/aoe4-abbasid-golden-age.spec.ts:93 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:95 | g95-noname | acceptance/aoe4-abbasid-golden-age.spec.ts:95 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:96 | g96-code | acceptance/aoe4-abbasid-golden-age.spec.ts:96 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:108 | g28-throw | acceptance/aoe4-abbasid-golden-age.spec.ts:108 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:115 | g-noamount | acceptance/aoe4-abbasid-golden-age.spec.ts:120 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:115 a finite berry stock gains 800 food | g-noamount | acceptance/aoe4-abbasid-golden-age.spec.ts:120 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:115 and runs out later with a mill than without | g-noremaining | acceptance/aoe4-abbasid-golden-age.spec.ts:121 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:118 | g-anybuilding | acceptance/aoe4-abbasid-golden-age.spec.ts:118 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:119 | g-nodepleted | acceptance/aoe4-abbasid-golden-age.spec.ts:119 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:120 | g-noamount | acceptance/aoe4-abbasid-golden-age.spec.ts:120 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:121 | g-noremaining | acceptance/aoe4-abbasid-golden-age.spec.ts:121 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:124 | g-everymill (alt: every mill adds) | acceptance/aoe4-abbasid-golden-age.spec.ts:126 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:124 a second mill adds nothing | g-everymill | acceptance/aoe4-abbasid-golden-age.spec.ts:126 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:126 | g-everymill | acceptance/aoe4-abbasid-golden-age.spec.ts:126 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:129 | g-unlimited (alt: null read as 0) | acceptance/aoe4-abbasid-golden-age.spec.ts:131 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:129 an unlimited berry stock stays unlimited | g-unlimited | acceptance/aoe4-abbasid-golden-age.spec.ts:131 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:131 | g-unlimited | acceptance/aoe4-abbasid-golden-age.spec.ts:131 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:134 | g-topup (alt: a run-out stock topped up) | acceptance/aoe4-abbasid-golden-age.spec.ts:136 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:134 a berry stock that ran out before the mill | g-late | acceptance/aoe4-abbasid-golden-age.spec.ts:138 |
| claim acceptance/aoe4-abbasid-golden-age.spec.ts:134 is not topped up | g-topup | acceptance/aoe4-abbasid-golden-age.spec.ts:136 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:136 | g-topup | acceptance/aoe4-abbasid-golden-age.spec.ts:136 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:137 | g-nodepleted | acceptance/aoe4-abbasid-golden-age.spec.ts:137 |
| acceptance/aoe4-abbasid-golden-age.spec.ts:138 | g-late | acceptance/aoe4-abbasid-golden-age.spec.ts:138 |

Some breaks fail other tests as well. For example, g28-throw fails every test, and g63-early also fails `:76`. For the helper items (`:28`, `:36`, `:37`, `:39`, `:108`), the first failing line in each failing test's stack is the helper line itself, ahead of the caller's line. g95-noname and g96-code each failed only their own line. A first try at each, in `inRange` (a path the influence share does not use), failed nothing, so I moved both breaks to the code that builds this issue: `keyedRecord` and `inputNumber`.

## Codegen, build, lint

- codegen: unset in REPO.md.
- build: not re-run. This pass changes only acceptance spec files, which `next build` does not compile. `next build` passed at 664fa5d in reports 5 and 6.
- lint at 5fd8a63: `npx tsc --noEmit` is clean, and `npm run lint:dup` found 0 clones.
- `git diff --stat f0b170b`: the two acceptance spec files only. The working tree is clean.

## Invariant check

- A1, A2 and A3: no production code or data changed in this pass. A1 is upheld in the edited spec, because the boost tech id is read from the data, not written into the test.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `acceptance/aoe4-abbasid-documented-api.spec.ts:53`: the stale note expectation for the administration wing (Rework 2).
- `acceptance/aoe4-abbasid-golden-age.spec.ts:73` and `:96`: a test-name claim and an issue-code claim that no break could fail.

## Out-of-scope findings

None new.

## Verdict
verdict: needs_review
tip: 5fd8a639ace0abe64073eb5c4694cdb0640b124c
