# SGS-243 ticket re-spec (report 5)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-243-raise-build-step-limit-to-1000.md

## Summary

SGS-243 "Raise the AoE4 build order step limit from 200 to 1000", component aoe4-build-order, Chore, Risk high, about 10 business-logic lines. It depends on SGS-239, SGS-241 and SGS-242. This re-spec (Re-spec 2) folds in the two spec gaps from spec-gate report 4:

1. [mechanical] Scope 2 now defines the worst-case `start` line as a start that passes the check: every `NODE_REFS` entry is present in `start.villagers` (`formatStart` in `parse-text.ts` prints zero counts too), the counts sum to the catalog's start total (`startProblems` in `schema.ts`), and there is a rally. The helper takes the longest `formatStart` line among such starts. Criterion 3 (respec 2) now requires the start to name every ref and a rally, and fails if a valid start gives a longer `formatStart` line.
2. The S3 time hotspot. I re-explored it. At origin/main the simulate route exports no `maxDuration` and the repo has no Vercel config file, so the deployed function runs under Vercel's default duration. Scope 6 now sets two fixed limits:
   - **Ceiling**: the worst-case simulate request answers within 5 s on `next dev` after the route is compiled. That is half of 10 s, the smallest default Vercel gives a function on any plan. This is listed under Unverified assumptions.
   - **Scaling factor**: on `simulateBuildOrder` directly, the 1000-step worst-case build takes at most 5 times as long as its 200-step cut. Each time is the fastest of several runs after a warm-up.
   - Going over either limit is the stop-and-report condition. The implementer must not change simulation logic or raise either limit.

   The worst-case simulate build must now pass `checkBuildOrder` against the real English data the route loads. One builder makes both the 1000-step build and the 200-step cut. Criterion 6 is rewritten to assert the 5 s ceiling. A new unit criterion covers the scaling check and names the quadratic per-instant walk as the break it must catch.

To check that the factor can pass at the base, I ran a throwaway calibration in scratch checkout `ticket-SGS-243`. I used the Spear/Longbow prebuilt build padded with blocks of a house, a repeated barracks, spearmen and never-met reaction rallies, at 3600 s with real data. The fastest of three runs was 240 ms at 196 steps and 321 ms at 996 steps, a ratio of about 1.3x. The ticket quotes this only as calibration. The measure file was deleted with the scratch checkout.

The criteria cover:
- both step caps
- the unchanged bounds table
- the text cap and worst-case build
- the byte cap
- the routes' byte and body limits
- the simulate ceiling (respec 2)
- simulate scaling (respec 2, new)
- unchanged results
- openapi
- docs
- the Chore check
- invariants

Diagrams: none. This is a single-component change outside the core control loop, and the ticket says so in the template's sentence.

Open questions: none.

Overlap: none new. The ticket still depends on SGS-239, SGS-241 and SGS-242.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main`:
- **Errors: 0.** I fixed one: a `vercel.json` mention was read as a Scope path that does not exist. I reworded it as "Vercel project config file".
- **Warning that stands: review-only on criterion 10, the docs criterion.** It covers prose in `docs/aoe4-build-order.md` and `docs/aoe4-build-order-format.md`, which no test can run. `openapi.json` is covered by the contract-spec criterion. Spec-gate report 4 accepted the same warning.

The searches behind spec-gate items 2, 11 and 17 found no new sites. The two gaps change only the definition of the worst-case build and the time rule. They add no new doc, test or rule statement beyond the new unit test. Since this ticket is high risk, spec-gate runs the item self-check.

Scratch checkout `ticket-SGS-243` was created at 3d12676 and removed after this report was written.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-243-raise-build-step-limit-to-1000.md
risk: high
questions: 0
