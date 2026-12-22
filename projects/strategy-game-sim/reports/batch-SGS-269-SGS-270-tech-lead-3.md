# Tech-lead: batch SGS-269-SGS-270

## Decision

No blockers and no untested hotspots. Both update PRs pushed (fast-forward, merges of origin/main on top of the old heads) and their bodies and titles rewritten from the current diff.

Both tasks are standalone against `main` (each depends only on the integrated SGS-266); neither stacks on the other, so the stack check is per branch: each branch's diff against `origin/main` holds only its own task's commits plus merges of `origin/main`.

## PRs (bottom to top)

### https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275 - base `main` - update - head a8575d8b67080684bfc903c834c0064e9e2ff10c

## Merge risk
**medium** - adds `unavailable-node` to the public `BuildOrderIssue.code` enum and rejects Abbasid orders that name boar, which the API accepted before; backward-compatible for English, and a revert undoes it.

## Review focus
- [`lib/aoe4-build-order/schema.ts:321-333`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-d6dc7551ac06a7b81b7fba568c068b4b268bcf8ca3e62296c5031c1e4791558eR321-R333) - a node position not threaded with the catalog would let an Abbasid boar ref through to the engine, and a forbid check on a `boar: 0` start key would reject the Abbasid default start - check every node position passes the catalog and the start key forbids only a count above 0 -
  pinned by [`lib/aoe4-build-order/forbidden-nodes.test.ts`: boar in a node ref](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-4d91663836840d16c155db3f0976840562dc914d1f5abcd5eafdb9ec8a2be8f0R107-R147)

### https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276 - base `main` - update - head 66ba0c09a8f2dfa42d6d2414976960cf43e31129

## Merge risk
**medium** - changes what the public simulate request's `influenceCoverage` input means for Abbasid (`house-of-wisdom` is now the Golden Age share) and changes every Abbasid result's gather and construction times; backward-compatible for English, no `criticalPaths` symbol changes, and a revert undoes it.

## Review focus
- [`lib/aoe4-build-order/abbasid-rules.ts:15-53`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-b4eb65208564be018bb9df59f71d01f1435c22406e2d62c71a2fdc9dd6bfb10cR15-R53) - a wrong count (houses counted, the starting town center dropped, rounding instead of flooring) or a boost applied to the whole rate would shift every Abbasid timing after the House of Wisdom - check the points, the tier pick and `1 + (rate - 1) x boost` -
  pinned by [`lib/aoe4-build-order/golden-age.test.ts`: Golden Age tiers in a run, Golden Age points](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-89f2e645646a3bae2b7926b64400eb6a45222b73d61ac27e48738dc5b4cb1beeR93-R155)
- [`lib/aoe4-build-order/simulate.ts:475`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-310305ffeb6ab9fa1ee43274c0609a8023b9c6106a9fbd1c97b9847949ad34f6R475-R475) - dividing the walk time too, or re-evaluating the duration after the start, would finish Abbasid buildings early once tier 2 is reached - check only the build part goes through the hook, once, at the start -
  pinned by [`lib/aoe4-build-order/golden-age.test.ts`: at tier 2 divide the build time of a construction started afterwards but not its walk](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-89f2e645646a3bae2b7926b64400eb6a45222b73d61ac27e48738dc5b4cb1beeR107-R119)
- [`lib/aoe4-build-order/abbasid-rules.ts:63-74`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-b4eb65208564be018bb9df59f71d01f1435c22406e2d62c71a2fdc9dd6bfb10cR63-R74) - topping up every mill, or a berry stock that already ran out, would hand out free food and undo a recorded run-out - check only instance 1 of the mill adds food and only to a finite, unexhausted stock -
  pinned by [`lib/aoe4-build-order/abbasid-rules.test.ts`: the orchard](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/276/files#diff-e11b68edc2ac99b9dd3f804bdea5d5d10fa99e782f453c12f8fcc59cdadcd22eR43-R76)

## What I reviewed

- SGS-269: `origin/main...a8575d8` (07b8152, 3a69816, e9473f4, plus merges 83332b2 and a8575d8 of origin/main): 20 files, +358/-43; reviewable business logic +34/-21 (`schema.ts`, `step-options.ts`, `data.ts`, `data-schema.ts`, `model.ts`, `effects.ts`).
- SGS-270: `origin/main...66ba0c0` (664fa5d, c02a0a8, f0b170b, a845267, 5fd8a63, plus merge 66ba0c0 of origin/main): 20 files, +824/-63; reviewable business logic +154/-13 (`abbasid-rules.ts`, `construction.ts`, `civ-rules.ts`, `data.ts`, `data-schema.ts`, `effects.ts`, `houses.ts`, `simulate.ts`).
- Checked against A1-A3: every new number is in `rules/abbasid.json` with source and unverified labels; the hooks are pure functions of engine state at the call (A3); nothing spends (A2). English keeps `NO_CIV_RULES` and has no `forbiddenNodes`. The `simulate.ts` hunks sit in `startConstruction` and `nodeRate`, not in a listed `criticalPaths` symbol; gather rates are recomputed per loop pass (`gatherRatesOf`), so a Golden Age tier reached at a building completion takes effect from that event. No nearBuilding effect in the data names `house-of-wisdom`, so reusing `influenceCoverage['house-of-wisdom']` as the Golden Age share collides with nothing. Both tickets' Open questions are `none`; no `Unverified assumptions` entries, so no Preview checks. No ticket Source names a `GitHub issue #<n>`, so no Fixes/Refs line.
- Suite report batch-SGS-269-SGS-270-suite-2 passed at 66ba0c0.

## Non-blocking notes

- The two PRs both edit `rules/abbasid.json`, `data.ts` (the `CivData` doc comment), `data-schema.ts` and the docs, without depending on each other; whichever merges second will need an origin/main merge. The conflicts are mechanical (adjacent optional fields and one doc comment line).
- SGS-269: an Abbasid build saved before this merge that names boar now loads but answers with `unavailable-node` instead of simulating. The M19 design asks for this; I added it to the PR summary. In the step table, such a build's boar ref shows its raw id (`step-table-model.ts:187` labels only nodes in `catalog.nodes`) and the picker has no boar choice. That is display only, on a build that is invalid anyway.
- SGS-270: `gatherRateModifier` now gets the live engine as `state`. `ABBASID_RULES` only reads it, but a later civ hook could change it. The `CivRules` type does not stop that.

## Verdict
verdict: OPENED
pr: SGS-269 275 a8575d8b67080684bfc903c834c0064e9e2ff10c update
pr: SGS-270 276 66ba0c09a8f2dfa42d6d2414976960cf43e31129 update
body: 275 rewritten
body: 276 rewritten
