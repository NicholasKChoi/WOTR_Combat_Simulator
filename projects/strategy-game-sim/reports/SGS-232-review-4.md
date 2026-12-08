# SGS-232 review, report 4

Branch `sgs-232-eng-1tc-sheep-run-out-idle-villagers`, tip `60d3f242fa18cfc7208a80fdc6eed4401d256653`, base `origin/main` (d8ae668). Full review (first review of this ticket). Scratch `review-sgs-232-eng-1tc-sheep-run-out-idle-villagers`.

## Summary

The data change is correct: one `whenever sheep runs out move all sheep to wood` reaction, appended after the gold reaction. A probe at the tip shows the sheep run out at 616.83 s with `idleVillagers` 0 (severity `info`). Lint, the full unit suite and `next build` pass. The mutation record is current and complete.

Two pre-existing tests were edited beyond what the ticket's rule allows ("expected values or how it locates the gold reaction"). The wood destination forces both edits, and the ticket's rule does not cover them, so the verdict is NEEDS_SPEC. Separately, the new test's name now claims more than the test checks (blocking `test` finding).

## Blocking findings

1. `lib/aoe4-build-order/simulate-triggers.test.ts:278-289` - contract (spec gap) - The old test compared every ENG 1TC start time with the infinite-node run except the last step (41 steps). The new test compares only the 33 steps that start before the sheep run-out (616.83 s) and adds a `sheepOut`-bounded filter. The ticket's Scope allowed only "step count, and which trailing steps stay unstarted when the nodes are infinite", and AC5 allows only expected values. My probe at the tip confirms the change must break the old assertion: steps 34-40 (five `build`, two `produce`) start 0.6-24.8 s earlier in the shipped run than in the infinite run, because the sheep villagers gather wood instead of infinite sheep. So `slice(0, -2)` equality cannot hold, and no rule covers the edit. The edit also weakens coverage: 8 steps between the sheep run-out and the gold reaction are no longer compared. The same probe shows a stronger option. A run with `nodeAmounts: { ...INFINITE_NODES, sheep: 3000 }` matches the shipped run on all 43 steps except the gold reaction (step 41, null versus 3305.17 s). That keeps 42 of 43 steps under comparison. Direction: the spec decides which form the test takes (see Spec gaps).
2. `lib/aoe4-build-order/simulate-house-gate.test.ts:130-133` - contract (spec gap) - The `[1090, ...]` row became `[1064, ...]`, and the comment changed from `By 1090 s` to `By 1064 s`. That changes an input duration, not an expected value. The change must break the old row: the cap is now reached at 1065.78 s, so the row's `populationCapReachedAt` `toBeNull()` cannot hold at 1090 s. The implementer reported this deviation. The choice is reasonable: 1064 s is the nearest whole second short of the cap, and a probe shows spawned population 198 at 1064 s with the cap reached by a spawn at 1065.78 s. That spawn's unit was already in production, so the comment's claim plausibly holds. But AC5 does not allow the edit. Note also that the cap-instant row at line 142 already runs ENG 1TC at `Math.floor(1065.78)` = 1065 s, so the 1064 s row is one second from an existing check. The spec decides whether this row's duration tracks the cap, or whether the row is dropped as redundant.
3. `lib/aoe4-build-order/builds.test.ts:157` - test - The name `leaves no villager idle at any node run-out` claims every run-out. The test runs only to 1800 s (`simulateTo(1800)`), so a run-out after 1800 s is never checked. A concrete case: ENG 1TC's gold runs out at 3305.17 s. Deleting the gold reaction would leave gold gatherers idle there, and this test would still pass. The implementer removed "through 1800 s" from the name so that it needed no claim row ("no production break distinguishes the horizon"). That turns a scoped claim into a broader one the assertions do not make. Direction: name the test `leaves no villager idle at any node run-out through 1800 s`, as criterion 1 states. Add a claim row for "through 1800 s" whose break moves a run-out with idle villagers late into the horizon. For example, delete the ENG 1TC sheep reaction and raise the `sheep` amount in `data/aoe4-build-order/rules/base.json` so the sheep run out between 1200 and 1800 s. Before the break, all `idleVillagers` are 0. After it, the sheep warning has `idleVillagers` 8 at that time, and the test fails at `builds.test.ts:160`. This is not text-only: it needs a mutation row.

## Acceptance criteria

1. New unit test in `builds.test.ts` on every prebuilt build, no `it.runIf`, fails at the base on ENG 1TC, passes on all four: **pass**. It is `builds.test.ts:157`, inside the `describe.each` with no `runIf`. The regression record shows it failing at base d8ae668 on `builds.test.ts:160` with `sheep at 616.83...: expected 8 to be +0`. The suite passes at the tip. (Its name is finding 3.)
2. The sheep check runs, not skips, on ENG 1TC and passes: **pass**. The `CHECKS['sheep gatherers move off at run-out']` predicate selects builds that have a reaction moving from `sheep`, and `english-1tc.json` now has one. The implementer's per-build record shows it runs on three builds and skips on Spear/Longbow. The suite passes.
3. No `farm-idle` warning at 1200, 1800 or 3600 s; floors and cap met; those tests' assertions unchanged: **pass**. Those `builds.test.ts` tests are untouched by the diff and pass.
4. The gold reaction is still the first reaction step, and the paste round-trip holds (existing tests unchanged): **pass**. In the JSON, the sheep reaction is appended after the gold reaction. The round-trip test is unchanged and passes.
5. Shifted tests are edited only in expected values or in how they locate the gold reaction, each listed: **fail**. Every edit is listed, but `simulate-triggers.test.ts:278-289` and the `simulate-house-gate.test.ts:133` row change more than expected values (findings 1 and 2, spec gaps). The other edits are expected values only or the gold-reaction locator: the other house-gate digests and cap instant, spend-population 406 to 414, cap-mark 1095/18:15 to 1066/17:46, and the triggers-spec locator. The full unit suite passes (3518 passed, 8 skipped).
6. No doc paragraph named in Scope contradicts the build file, and the README states the sheep reaction without a measured time: **pass**. The README `english-1tc` entry names the reaction and has no time. Its claims "no villager is idle at the sheep run-out" (probe: `idleVillagers` 0) and "none waits for a farm" (the farm-idle tests pass) hold. The UI doc clause "every `node-depleted` warning through 1800 s has `idleVillagers` 0" holds, per the new test on all four builds.
7. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- A1 (game numbers only from data files): holds. Only a data file gained a step, and no engine code changed.
- A2 (resources never negative): holds. The engine is untouched, and the reaction is a `move` with no cost.
- A3 (deterministic): holds. No randomness added, and the pinned digests reproduce.
- spec-checklist: Contracts (no Key surfaces renamed), Scope (nothing out of scope; Spear/Longbow sheep untouched; no `golang/`), Naming, and A1-A3 all hold. No open question was answered with a constant.

## Mutation record check

- `mutation-items.sh <checkout> origin/main` prints `at 60d3f242fa18cfc7208a80fdc6eed4401d256653 4a26139d9eeccf62`. This equals the hash quoted in `SGS-232-implementer-3.md`, so the record is current.
- Every one of the 21 items the script prints has a row whose failing `file:line` is its own assertion or row. The test claim rows for `builds.test.ts:157` ("leaves no villager idle", "any node") and `simulate-triggers.test.ts:278` (both claims) each fail on an assertion that checks that claim.
- The "through 1800 s" claim was removed from the name rather than given a row (finding 3).

## Bot reconciliation

No `reviewBot` CLI or rules file is configured (`reviewBot.cli` and `rulesFile` are empty). Nothing to reconcile.

## Lint and build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npm test`: 106 files passed, 1 skipped; 3518 tests passed, 8 skipped.
- `npx next build`: succeeded.

## Non-blocking notes

- `simulate-triggers.test.ts:284`: `expect(sheepOut).not.toBeNull()` also passes when `sheepOut` is `undefined` (no sheep depletion row). Line 286 still catches that case, because the filter then keeps nothing. Checking `toBeGreaterThan(0)` on the value would state the intent directly.
- `builds.test.ts:157` passes without checking anything on a build with no run-out by 1800 s. That is acceptable for a rule over every build, and the SONE break shows it can fail on Spear/Longbow.
- `docs/aoe4-build-order-ui.md:259`: the edited line is about 160 characters, while the paragraph wraps at about 110. This is cosmetic.
- `docs/aoe4-build-order-ui.md:135` still shows `Population cap 18:15` as an example label. It is only an example of the format and matches `chart-markers.test.ts:195-196`, so it is not untrue.

## Coverage

- Files reviewed: all 9 in the diff, plus the `simulate-triggers.test.ts` and `simulate-house-gate.test.ts` context, the `test-helpers.ts` `INFINITE_NODES`, the `model.ts` result fields, and the `data/aoe4-build-order/README.md` sibling entries (lines 70-92 and 149).
- Probes (scratch-only test files, deleted afterwards) compared shipped, infinite and sheep-only-finite start times, the depletion warnings at 3600 s, and the population at 1060 and 1064 s.
- UI inspection: not run. The diff changes no UI code (components, styles or markup), only data values the page displays. The checklist's page load was not done for the same reason.
- No acceptance or browser specs were run (review role). acceptance-test should cover `aoe4-build-order-m3-flow.spec.ts`, `aoe4-build-order-m4-flow.spec.ts` and `smoke-preview.spec.ts`, which the implementer left unrun.
- REPO.md review checklist: "Every diff" (build run; no page touched) and "AoE4 build order" (no helper copied; the doc sentences were checked against the engine) applied.

## Spec gaps

- `simulate-triggers.test.ts` `keeps every ENG 1TC start time`: with the sheep-to-wood reaction, the shipped and infinite-node runs differ on steps 34-40, so the Scope's "step count, and which trailing steps stay unstarted" cannot keep the test passing. The spec must decide the test's new form. Options: (a) compare only steps that start before the sheep run-out, as the implementer did (33 of 43 steps); or (b) compare the shipped run with a run where every node but `sheep` is infinite (`{ ...INFINITE_NODES, sheep: 3000 }`), which by probe matches on all steps but the gold reaction (42 of 43). Then amend AC5 to allow it. Decided by tech-lead/ticket. [mechanical]
- `simulate-house-gate.test.ts` ENG 1TC "short of the cap" row: the cap moved from 1094.94 s to 1065.78 s, so the 1090 s row cannot stay short of the cap. The spec must decide whether this row's duration may follow the cap instant (1064 s, the nearest whole second short of it, as the implementer did) or whether the row is dropped, since the cap-instant row already runs at 1065 s. Then amend AC5 to allow it. Decided by tech-lead/ticket. [mechanical]

## Verdict

verdict: NEEDS_SPEC
tip: 60d3f242fa18cfc7208a80fdc6eed4401d256653
