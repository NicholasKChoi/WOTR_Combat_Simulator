# Tech-lead gate: batch SGS-268 to SGS-270

## Decision

No blockers and no untested hotspots. All three branches pushed (plain fast-forward pushes, no force), #274 and #275 updated, #276 opened as a draft. Each PR targets `main` directly: SGS-266, the shared dependency, is integrated, so there is no stack between them.

## PRs, bottom to top

### SGS-268: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274 (base `main`, update, head 9abcd325ad84e4f8796e95ef6f27ad3eec7f6b80)

Body and title rewritten (`pr.sh body` printed `body #274 rewritten`). #274 is not a draft; I left that flag alone.

## Merge risk
**medium** - adds a `research` variant to the public `StepWaitDetail` response schema (backward-compatible addition; a revert undoes it); no `criticalPaths` symbol changes.

## Review focus
- [`lib/aoe4-build-order/research.ts:82-85`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-6dea0adf30bf11d9accf8e7e324e7d858172051b5845ec1a4cbae0e47c1be4d4R82-R85) - a gate placed after the building check, or one that returns a reserve, would hold back other orders' payments or report the wrong wait for every gated Abbasid tech - check the gate sits between the age and building checks and returns no `reserve` -
  pinned by [`lib/aoe4-build-order/research-gate.test.ts`: waits on the wing, not the building / waits on the age, not the wing / reserves nothing](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-b68e08024f9c652b8e05ca6b3e38aa605c3305469df7267099c3e8d3d71ac89eR57-R86)
- [`lib/aoe4-build-order/research.ts:16-29`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-6dea0adf30bf11d9accf8e7e324e7d858172051b5845ec1a4cbae0e47c1be4d4R16-R29) - granted units bypass the supply check and add to `population` directly, so a double count (here and in the spawn path) or a missed one would skew every later population wait - check population rises by exactly the granted popcap and `unitsProduced` gains the units at the completion instant -
  pinned by [`lib/aoe4-build-order/research-gate.test.ts`: research grants](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-b68e08024f9c652b8e05ca6b3e38aa605c3305469df7267099c3e8d3d71ac89eR98-R154)

### SGS-269: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275 (base `main`, update, head 83332b251f57d3c5cb913003df6beb26dc579db8)

Body and title rewritten (`body #275 rewritten`).

## Merge risk
**medium** - adds `unavailable-node` to the public `BuildOrderIssue.code` enum and rejects Abbasid orders that name boar, which the API accepted before; backward-compatible for English, and a revert undoes it.

## Review focus
- [`lib/aoe4-build-order/schema.ts:321-333`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-d6dc7551ac06a7b81b7fba568c068b4b268bcf8ca3e62296c5031c1e4791558eR321-R333) - a node position not threaded with the catalog would let an Abbasid boar ref through to the engine, and a forbid check on a `boar: 0` start key would reject the Abbasid default start - check every node position passes the catalog and the start key forbids only a count above 0 -
  pinned by [`lib/aoe4-build-order/forbidden-nodes.test.ts`: boar in a node ref](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-4d91663836840d16c155db3f0976840562dc914d1f5abcd5eafdb9ec8a2be8f0R107-R147)

### SGS-270: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276 (base `main`, new, head 5fd8a639ace0abe64073eb5c4694cdb0640b124c)

Opened as a draft with `pr.sh create` (`created #276`), body set (`body #276 rewritten`).

## Merge risk
**medium** - changes what the public simulate request's `influenceCoverage` input means for Abbasid (`house-of-wisdom` is now the Golden Age share) and changes every Abbasid result's gather and construction times; backward-compatible for English, no `criticalPaths` symbol changes, and a revert undoes it.

## Review focus
- [`lib/aoe4-build-order/abbasid-rules.ts:15-53`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-b4eb65208564be018bb9df59f71d01f1435c22406e2d62c71a2fdc9dd6bfb10cR15-R53) - a wrong count (houses counted, the starting town center dropped, rounding instead of flooring) or a boost applied to the whole rate would shift every Abbasid timing after the House of Wisdom - check the points, the tier pick and `1 + (rate - 1) x boost` -
  pinned by [`lib/aoe4-build-order/golden-age.test.ts`: Golden Age tiers in a run, Golden Age points](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-89f2e645646a3bae2b7926b64400eb6a45222b73d61ac27e48738dc5b4cb1beeR93-R155)
- [`lib/aoe4-build-order/simulate.ts:472`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-310305ffeb6ab9fa1ee43274c0609a8023b9c6106a9fbd1c97b9847949ad34f6R472-R472) - dividing the walk time too, or re-evaluating the duration after the start, would finish Abbasid buildings early once tier 2 is reached - check only the build part goes through the hook, once, at the start -
  pinned by [`lib/aoe4-build-order/golden-age.test.ts`: at tier 2 divide the build time of a construction started afterwards but not its walk](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-89f2e645646a3bae2b7926b64400eb6a45222b73d61ac27e48738dc5b4cb1beeR107-R119)
- [`lib/aoe4-build-order/abbasid-rules.ts:63-73`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-b4eb65208564be018bb9df59f71d01f1435c22406e2d62c71a2fdc9dd6bfb10cR63-R73) - topping up every mill, or a berry stock that already ran out, would hand out free food and undo a recorded run-out - check only instance 1 of the mill adds food and only to a finite, unexhausted stock -
  pinned by [`lib/aoe4-build-order/abbasid-rules.test.ts`: the orchard](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-e11b68edc2ac99b9dd3f804bdea5d5d10fa99e782f453c12f8fcc59cdadcd22eR43-R76)

## What I reviewed

Scratch: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/tech-lead-SGS-268-SGS-270`. `origin/main` is 32c978a.

- SGS-268 `origin/main...sgs-268-wing-gating-grants` (merge base 32c978a; c3c0368 is an ancestor of the pushed tip): 19 files, +579/-35 in total. Business logic is +86/-6 in `research.ts`, `data.ts`, `data-schema.ts`, `model.ts`, `simulate.ts` and `wait-detail.ts`.
- SGS-269 `origin/main...sgs-269-berries-no-boar` (merge base 32c978a; e9473f4 is an ancestor of the pushed tip): 20 files, +358/-43 in total. Business logic is +34/-21 in `schema.ts`, `step-options.ts`, `data.ts`, `data-schema.ts`, `model.ts` and `effects.ts`.
- SGS-270 `origin/main...sgs-270-golden-age-orchard` (merge base 51814b3): 20 files, +824/-63 in total. Business logic is +153/-12 in `abbasid-rules.ts` (new), `civ-rules.ts`, `construction.ts`, `data.ts`, `data-schema.ts`, `effects.ts`, `houses.ts` and `simulate.ts`.

What I checked:
- **Invariants A1, A2, A3.** All game numbers are in `rules/abbasid.json` or `rules/base.json`. The gate is a wait with no reserve, and grants and the orchard spend nothing. `ABBASID_RULES` is frozen and has no state, and it iterates `state.buildings` in insertion order, so results stay deterministic.
- **Grants.** `resolveUnitEntry` never returns undefined for a unit baseId that `checkResearchGrants` has accepted, because it falls back to `entries[0]`. So the `!` in `grantUnits` cannot throw for shipped data.
- **Rate and run-out timing.** Gather rates and run-out times are recomputed every loop iteration in `simulateBuildOrder`, after `runInstant`, so the Golden Age rate change and the orchard top-up take effect at their event instant.
- **First mill.** The mill instance number is assigned at completion (`addBuildingInstance` in `completeConstruction`), so instance 1 really is the first completed mill.
- **Import cycle.** `civ-rules.ts` now imports `abbasid-rules.ts`, which imports `effects.ts`. `effects.ts` has only type imports, so this adds no import cycle.
- **Stack check.** Each branch's diff against `origin/main` holds only its own task.

## Non-blocking notes

- SGS-270 was built on 51814b3, one commit behind `origin/main` (SGS-267 cost effects at 32c978a is not in it). #274, #275 and #276 all edit the same lines in `rules/abbasid.json`, `CivData`, `civRulesFileSchema`, the hand-value count in `abbasid-data.test.ts`, and nearby doc sentences. Whichever merges second and third will need the rebase or merge step. The conflicts look mechanical, but no combined run of the three exists yet, and SGS-271 depends on all of them.
- SGS-269: an already-saved Abbasid build that names boar now gets an `unavailable-node` issue and no result when loaded. I found no shipped build or template that does. This is the behavior the design asks for, but the owner may see it on old saved builds.
- SGS-269: `components/apps/aoe4-build-order/step-table-model.ts:187` labels a node only when it is in `catalog.nodes`. A boar value on Abbasid therefore shows as the raw id `boar` instead of its label, next to the validation issue. Cosmetic only.
- SGS-270: `goldenAgePoints` walks every completed building on each `nodeRate` call (once per ref per loop iteration). That cost is small for one run but is paid on every build-search candidate. Not measured.
- #274 is not a draft, and I did not change that.

## Verdict
verdict: OPENED
pr: SGS-268 274 9abcd325ad84e4f8796e95ef6f27ad3eec7f6b80 update
pr: SGS-269 275 83332b251f57d3c5cb913003df6beb26dc579db8 update
pr: SGS-270 276 5fd8a639ace0abe64073eb5c4694cdb0640b124c new
body: 274 rewritten
body: 275 rewritten
