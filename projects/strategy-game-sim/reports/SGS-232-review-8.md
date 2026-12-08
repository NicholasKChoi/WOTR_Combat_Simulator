# SGS-232 review, report 8

Branch `sgs-232-eng-1tc-sheep-run-out-idle-villagers`, tip `4e7bfd2eaba8f972562515102d76f537f4b7b473` (commits `60d3f24` and `4e7bfd2`), base `origin/main`. Full review, not delta. Scratch `review-sgs-232-eng-1tc-sheep-run-out-idle-villagers`.

## Summary

The data change is one reaction, `whenever sheep runs out move all sheep to wood`, added to `english-1tc.json` after the gold reaction. That fixes the bug at the cause the ticket names: the build had no sheep reaction. The Re-spec 1 rework landed as the ticket's Scope requires:
- the new test's name states the 1800 s horizon, and the record has a horizon row;
- the triggers test compares the shipped run with a run where only sheep is finite;
- the house-gate row past the cap is deleted, along with its comment.

Lint, the full unit suite, `next build`, and a page load at 1200, 1280 and 1800 px are all clean. The mutation record is current and complete. There are no blocking findings.

## Blocking findings

None.

## Acceptance criteria

1. (respec 1) New unit test on every build, named with "through 1800 s", fails at the base, passes on all four, no `it.runIf`, horizon row in the record: **pass**.
   - The test is `builds.test.ts:157` `leaves no villager idle at any node run-out through 1800 s`, inside the `describe.each`, with no `runIf`.
   - Report 3's regression record shows it failing at base d8ae668 on `builds.test.ts:160` with `sheep at 616.83...: expected 8 to be +0`. That is the assertion that names the bug.
   - Report 7 has a HORIZON row: no sheep reaction plus sheep amount 6500 puts the run-out at 1272.26 s, and the test fails on `:160`. A test stopped at 1200 s would pass under that break.
2. The sheep check runs on ENG 1TC and passes: **pass**. The `CHECKS['sheep gatherers move off at run-out']` predicate selects ENG 1TC because the build now has a move-from-`sheep` reaction. The per-build record says the check runs on ENG 1TC, Council Hall and King's Palace, and skips on Spear/Longbow. The suite passes.
3. No `farm-idle` warning at 1200, 1800 or 3600 s; floors and cap met; assertions unchanged: **pass**. Those `builds.test.ts` tests are outside the diff and pass.
4. The gold reaction is still the first reaction step, and the paste round-trip holds: **pass**.
   - In the JSON, the sheep reaction comes after the gold reaction.
   - `runs its first gold deposit dry ...` (`builds.test.ts:122`, `findIndex((step) => step.reaction)`) and the round-trip test are unchanged and pass.
5. (respec 1) Shifted tests are edited only in the allowed ways, each listed, and the full suite passes: **pass**. Every edit is an expected value, the gold-reaction locator (`aoe4-simulate-api-triggers.spec.ts:453-455`), or one of the Scope forms:
   - the sheep check name;
   - the triggers comparison run;
   - the house-gate 1090 s row and its comment, deleted.

   Reports 3 and 7 list each edit with its reason. `npm test`: 106 files passed, 1 skipped; 3517 tests passed, 8 skipped.
6. (respec 1) The triggers test compares against a sheep-only-finite run, makes each check, and every name claim has a failing row: **pass**.
   - `simulate-triggers.test.ts:278-290` compares all steps but the gold reaction (`:287`).
   - The gold reaction starts in the shipped run (`:285`) and not in the comparison run (`:288`).
   - With every node infinite, both reactions stay null (`:289`).
   - Record rows: GOLD100 (early gold run-out) fails `:287`, ALLINF fails `:287`, SHEEP100 fails `:289`.
7. (respec 1) The short-of-the-cap test has no row at or past the cap instant, and the ENG 1TC cap-instant row passes: **pass**.
   - The `it.each` at `simulate-house-gate.test.ts:130` holds only the 1060 s row, and the cap is at 1065.78 s.
   - The cap-instant row (`:138`) runs to `Math.floor(1065.78)` = 1065 s, asserts `populationCapReachedAt` null there, and passes.
8. (respec 1) acceptance-test runs the m3-flow, m4-flow and smoke-preview specs at the tip: **unverified**. This criterion belongs to acceptance-test, which runs after review. The review role runs no browser specs.
9. No Scope doc paragraph contradicts the build file, and the README states the sheep reaction without a measured time: **pass**.
   - The README `english-1tc` entry (`data/aoe4-build-order/README.md:86-88`) names the reaction exactly as the paste format renders it and gives no time. Its claims "no villager is idle at the sheep run-out" and "none waits for a farm" are made true by the new idle test and the unchanged farm-idle tests.
   - The UI doc clause (`docs/aoe4-build-order-ui.md:259`) "every `node-depleted` warning through 1800 s has `idleVillagers` 0" is made true by `builds.test.ts:157` on all four builds.
   - I found no other doc (`docs/`, root README, ARCHITECTURE.md, the lib README, page-help, openapi) that states ENG 1TC's reactions or the old cap time. The `Population cap 18:15` example at `docs/aoe4-build-order-ui.md:135` illustrates the format and matches `chart-markers.test.ts:195-196`.
10. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- A1 (game numbers only from versioned data files): holds. The only behavior change is one step in a build data file. No engine code changed.
- A2 (resources never negative): holds. The engine is untouched, and the new step is a `move` with no cost.
- A3 (deterministic): holds. No randomness or clock was added, and the pinned digests reproduce in the unit run.
- spec-checklist:
  - Contracts: no Key surface renamed.
  - Scope: the Spear/Longbow sheep are untouched, and nothing touches `golang/` or engine code.
  - Naming: holds.
  - A1-A3: hold.
  - No open question was answered with a constant.
- Milestone `none`, so there is no design doc to check.

## Mutation record check

- `mutation-items.sh <task checkout> origin/main` prints `at 4e7bfd2eaba8f972562515102d76f537f4b7b473 4f8ada31a5bc1fb6`, the hash quoted in `SGS-232-implementer-7.md`, so the record is current. No acceptance-test report of this ticket exists, so the hash comparison applies.
- All 19 printed items have a row in report 7, or in report 3 for the acceptance spec lines that `4e7bfd2` did not touch. Each row's failing `file:line` is the item's own assertion or row.
- Test claim rows:
  - `builds.test.ts:157`: NSR for "leaves no villager idle", SONE for "at any node run-out", HORIZON for "through 1800 s"; each fails `:160`.
  - `simulate-triggers.test.ts:278`: GOLD100 for "every start time but the gold reaction", ALLINF for "with only sheep finite" (both fail `:287`), SHEEP100 for "leaves both reactions unstarted when infinite" (fails `:289`).
- `simulate-house-gate.test.ts:130` prints as a `test` item only because collapsing the `it.each` to one row put the unchanged name on a changed line. The name and the `toBeNull()` at `:132` are pre-existing and untouched. The changed unit is the 1060 s row, and NSR fails it on its own digest at `:133`.
- Bug record: report 3 records the regression test failing at the base on the bug-naming assertion. No mutation was run by review.

## Bot reconciliation

No `reviewBot` CLI or rules file is configured (`cli` and `rulesFile` are empty). Nothing to reconcile.

## Lint, tests, build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npm test`: 106 files passed, 1 skipped; 3517 passed, 8 skipped. The skips are the accepted live-blob skips plus `runIf` skips.
- `npx next build`: succeeded.

## UI inspection

The diff changes no UI code, but the default build's data changes what the page shows. REPO.md "Every diff" asks for a page load, so I ran one:
- Served the task checkout with `next dev` on port 3871 and loaded `/apps/aoe4-build-order` (default build ENG 1TC) at 1200, 1280 and 1800 px.
- No page errors at any width, and no document-level horizontal overflow.
- The population chart label reads `Population cap 17:46`, matching the repinned acceptance values.
- The only element with clipped overflow is `chart-reorder-help`. It is outside the diff and appears at every width, so it is likely a visually hidden help text.
- I looked at the 1280 px screenshot and found nothing wrong. The server was stopped and the port is free.

## Non-blocking notes

- `simulate-triggers.test.ts:281`: `sheep: 3000` restates the shipped default. `inputsFor(ENGLISH).nodeAmounts.sheep`, the form the sibling at `:75` uses for gold, would follow the data. A changed default fails the test loudly, and `:256` pins it, so nothing is lost today.
- `simulate-triggers.test.ts:279`: the local `const run = ...` shadows the `run` imported from `./test-helpers` at `:10`. The old test named it `starts`, and a distinct name reads more clearly.
- `simulate-triggers.test.ts:283`: the test finds the gold reaction by position (`steps.length - 2`), while the acceptance spec finds it by what it moves. `:284` pins the length and `:288` its unstarted state, so a reorder fails the test rather than passing silently.
- `aoe4-simulate-api-triggers.spec.ts:453`: `'reaction' in s` checks that the key exists, not that it is true. That is enough for the shipped JSON, and NOFLAG shows the check can fail.
- `builds.test.ts:157` checks nothing on a build with no run-out by 1800 s (Spear/Longbow at defaults). It is a rule over every build, and SONE shows the row can fail on that build.
- `docs/aoe4-build-order-ui.md:259`: the edited line is about 160 characters, while the paragraph wraps at about 110. This is cosmetic.

## Coverage

- Files reviewed: all 9 in the diff. Also read:
  - the context of `builds.test.ts` (CHECKS, the gold and farm-idle tests);
  - the context of `simulate-triggers.test.ts` (`runEng`, the default-amounts block);
  - the context of `simulate-house-gate.test.ts`;
  - `test-helpers.ts` `INFINITE_NODES` and `rules/base.json` (the sheep amount);
  - the README sibling entries.
- Prior reports read: implementer-3, implementer-7, review-4, and the ticket's Re-spec 1.
- REPO.md checklist:
  - "Every diff": build run, page loaded.
  - "AoE4 build order": no helper or constant copied between `lib/aoe4-build-order/` modules; doc sentences checked against the code; page checked at 1200, 1280 and 1800 px.
  - Other sections: their paths are not touched.
- LESSONS.md (acceptance layout reads): the acceptance edits change expected values and a locator only, with no new layout comparisons.
- Not run (review role): acceptance and browser specs. acceptance-test owns criterion 8 (`aoe4-build-order-m3-flow.spec.ts`, `aoe4-build-order-m4-flow.spec.ts`, `smoke-preview.spec.ts`).
- LSP not available. No REVIEW.md in the repo.

## Verdict

verdict: APPROVE
tip: 4e7bfd2eaba8f972562515102d76f537f4b7b473
