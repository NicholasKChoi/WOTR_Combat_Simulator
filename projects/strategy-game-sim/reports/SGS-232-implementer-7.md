# SGS-232 implementer report 7 (rework per Re-spec 1, review-4)

- Ticket SGS-232, branch `sgs-232-eng-1tc-sheep-run-out-idle-villagers`, tip `4e7bfd2eaba8f972562515102d76f537f4b7b473` (one commit on top of `60d3f24`), checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-232-eng-1tc-sheep-run-out-idle-villagers`, base origin/main.
- `checkout.sh task` reused the checkout at the same tip. The checkout holds no `origin/<branch>` ref, so the own-commit check is skipped (no rewrite possible).

## Files touched (only the three test items the rework names)

- `lib/aoe4-build-order/builds.test.ts`: the test is named `leaves no villager idle at any node run-out through 1800 s`.
- `lib/aoe4-build-order/simulate-triggers.test.ts`: `keeps every ENG 1TC start time but the gold reaction with only sheep finite, and leaves both reactions unstarted when the nodes are infinite`. It compares the shipped run with a run of `{ ...INFINITE_NODES, sheep: 3000 }`: every step but the gold reaction (index `steps.length - 2`) starts at the same time; the gold reaction starts in the shipped run and is null in the comparison run; with all nodes infinite both reactions stay null. The `sheepOut` bounded filter is gone.
- `lib/aoe4-build-order/simulate-house-gate.test.ts`: the `[1064, ...]` row and its comment are deleted. The `it.each` keeps the single 1060 s row with its digest `fd4fa90abe985d4c`. The cap-instant row for `ENG 1TC` is untouched.

## Pre-existing tests edited (Re-spec 1 forms)

- `builds.test.ts:157`: name only (adds the horizon).
- `simulate-triggers.test.ts:278`: comparison form (Scope bullet 1).
- `simulate-house-gate.test.ts:130`: removed the row past the cap (Scope bullet 2). The cap-instant row at 138 passes with the cap at 1065.78 s and runs to `Math.floor` = 1065 s.

## Tests

- `npm test`: 106 files passed, 1 skipped; 3517 passed, 8 skipped, 0 failed (one test fewer than before, the deleted row).
- Invariants encoded: no `node-depleted` warning through 1800 s leaves a villager idle, on all four builds; the gold reaction is the only step that differs between the shipped run and the sheep-only-finite run; infinite nodes leave both reactions unstarted.
- No acceptance spec file was added or edited in this pass. The acceptance edits at `60d3f24` stand and were run alone in report 3 (triggers 60 passed, spend-population 7, population-cap-mark 19). acceptance-test still owns `aoe4-build-order-m3-flow.spec.ts`, `aoe4-build-order-m4-flow.spec.ts` and `smoke-preview.spec.ts`.
- Sheep check run/skip per build: unchanged from report 3 (runs on ENG 1TC, King's Palace, Council Hall; skipped on Spear/Longbow). The idle test runs on all four.

## Doc claims

None added or changed in this pass.

## Pinned outputs

`simulate-house-gate.test.ts` `ENG 1TC at 1060 s` digest `fd4fa90abe985d4c` (unchanged from the tip). `simulate-triggers.test.ts:284` pins 43 steps for ENG 1TC.

## Bug regression

Unchanged. `builds.test.ts` `prebuilt build ENG 1TC > leaves no villager idle at any node run-out` failed at base d8ae668 on `builds.test.ts:160` with `sheep at 616.83...: expected 8 to be +0` (report 3). This pass changes only the name. The name's horizon is exercised by the HORIZON row below.

## Mutation checks

`mutation-items.sh` at the final tip: `at 4e7bfd2eaba8f972562515102d76f537f4b7b473 4f8ada31a5bc1fb6` (same as the first run at this commit; no test file changed after).

Ran in scratch `mutate-232` (removed afterward), provisioned with `link-node-modules.sh .`. `tree-record.sh` on the task checkout before creating the scratch: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after removing it: same listing and hash (match). Each break was reset with `git checkout -- .` and `git diff --exit-code`.

Breaks (scratch only): NSR = delete the ENG 1TC sheep reaction (base behavior); SBIG = sheep amount 3000 to 30000 (`rules/base.json`); SONE = sheep amount 1; HORIZON = NSR plus sheep amount 6500 (sheep run out at 1272.26 s, inside 1200 to 1800 s); GOLD100 = first 4000 amount to 100 (gold runs dry early in the shipped run); GOLDBIG = first 4000 amount to 400000 (gold never runs out); DT3000 = `simulate.ts:296` returns `isDepleted(...) || state.time >= 3000`; SHEEP100 = `simulate.ts:296` returns `isDepleted(...) || (node === 'sheep' && state.time >= 100)`; ALLINF = test edit, the comparison run uses all-infinite nodes (the rejected old form).

| Item | Break | Failing assertion |
|------|-------|-------------------|
| builds.test.ts:151 | SBIG | builds.test.ts:151 (`expected [] to include 'sheep'`; also fails on Council Hall and King's Palace) |
| builds.test.ts:157 test, claim "leaves no villager idle" (claim row) | NSR (ENG 1TC base behavior) | builds.test.ts:160 (`sheep at 616.83: expected 8 to be +0`) |
| builds.test.ts:157 claim "at any node run-out" (claim row) | SONE (Spear/Longbow, no sheep reaction) | builds.test.ts:160 (`sheep at 0.27: expected 6 to be +0`) |
| builds.test.ts:157 claim "through 1800 s" (claim row, horizon) | HORIZON 6500 | builds.test.ts:160 (`sheep at 1272.26: expected 8 to be +0`); 5500 gave 1084.99 and also fails |
| builds.test.ts:160 | NSR, GOLD100, SHEEP100 | builds.test.ts:160 |
| simulate-house-gate.test.ts:117 | NSR | simulate-house-gate.test.ts:122 (`97bf145f743ff06b`) |
| simulate-house-gate.test.ts:130 test and the 1060 s row | NSR | simulate-house-gate.test.ts:133 (`bc6d3b97d709cf02`; the row is the test's only row) |
| simulate-house-gate.test.ts:138 | NSR | simulate-house-gate.test.ts:142 (`1094.94 vs 1065.78`) |
| simulate-triggers.test.ts:278 claim "keeps every start time but the gold reaction" (claim row) | GOLD100 | simulate-triggers.test.ts:287 |
| simulate-triggers.test.ts:278 claim "with only sheep finite" (claim row, rejected alternative) | ALLINF (all-infinite comparison) | simulate-triggers.test.ts:287 |
| simulate-triggers.test.ts:278 claim "leaves both reactions unstarted when the nodes are infinite" (claim row) | SHEEP100 | simulate-triggers.test.ts:289 (`100` vs `null`) |
| simulate-triggers.test.ts:284 | NSR | simulate-triggers.test.ts:284 (42 vs 43) |
| simulate-triggers.test.ts:285 | GOLDBIG | simulate-triggers.test.ts:285 (`the gold reaction starts in the shipped run`) |
| simulate-triggers.test.ts:287 | GOLD100 (also ALLINF) | simulate-triggers.test.ts:287 |
| simulate-triggers.test.ts:288 | DT3000 | simulate-triggers.test.ts:288 (`3000` vs `null`) |
| simulate-triggers.test.ts:289 | SHEEP100 | simulate-triggers.test.ts:289 |
| acceptance/aoe4-population-cap-mark.spec.ts:28, 81, 105, 123; acceptance/aoe4-simulate-api-spend-population.spec.ts:142; acceptance/aoe4-simulate-api-triggers.spec.ts:454, 455 | Unchanged by this pass: text and lines identical to the tip `60d3f24`. Rows and failing lines stand from report 3 (NSR and FLOOR on cap-mark and spend-population, NOFLAG on triggers:454, LATE on triggers:455). | as in report 3 |

## Codegen, build, lint

- Codegen: not configured. `npx next build`: succeeded. `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- No acceptance spec could not be run; none was edited in this pass.

## Invariant check

A1 (no number outside data files changed; this pass touches tests only), A2 (engine untouched; engine edits exist only as scratch breaks), A3 (no randomness added; the pinned digests reproduce) all hold.

## Unverified assumptions added

None.

## Defects fixed in code this ticket changes

None new.

## Out-of-scope findings

None new. Report 3's note about the `Population cap 18:15` example label in `docs/aoe4-build-order-ui.md` stands (an example of the format only).

## Verdict

verdict: needs_review
tip: 4e7bfd2eaba8f972562515102d76f537f4b7b473
