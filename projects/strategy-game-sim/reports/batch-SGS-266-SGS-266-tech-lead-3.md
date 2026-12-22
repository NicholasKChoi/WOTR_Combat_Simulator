# Tech-lead gate: batch SGS-266-SGS-266

## Decision

No blockers and no untested hotspots, so the PR is open as a draft.

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/272 - base `main` - new - head `ff9a156d817939c3103c8f7c1c6bb11ee622a7ad`

### Merge risk
**medium** - touches a public surface (OpenAPI 2.13.0: `BuildOrderIssue.code` drops `unmodeled-age-up`, which was only ever a response value, and requests that used to get a 400 for a wing now get a 200; the catalog gains `ageUpTechs`). The change is backward-compatible, a revert undoes it, and the `criticalPaths` symbols are unchanged.

### Review focus
- [`lib/aoe4-build-order/research.ts:24-26`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/272/files#diff-6dea0adf30bf11d9accf8e7e324e7d858172051b5845ec1a4cbae0e47c1be4d4R24-R26) - if the age-advance guard is wrong, an Abbasid wing could advance the age twice or past Imperial (the last-age throw would abort the simulation), or a lower-tier wing could skip an age. Check that the guard and the order are right: record the research and marker, then advance, then complete the step - pinned by [`lib/aoe4-build-order/age-up.test.ts`: a wing research](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/272/files#diff-472ebf6a0b2b369e99e6eaddd5de2e66508d8f8c35c877524aeae2c3eceb49d3R58-R131)
- [`lib/aoe4-build-order/wait-detail.ts:27-51`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/272/files#diff-3153df7581e6b6c85c34b3a369a81ee5d7ae452399a0006e7b907ac1573ae2af) - an age wait could name the wrong item: a wing that is only queued, a wing of another age, or the later of a landmark and a wing. Check that only the queue head with `busyUntil` set counts, and that ties go to the lower baseId - pinned by [`lib/aoe4-build-order/wait-detail.test.ts`: ageWait with an age-up tech in research](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/272/files#diff-636e67e62f7d3a88963ddd25ade847e58e1fc182cec06c2f4221747a6d8a3131R124-R151)
- [`lib/aoe4-build-order/simulate.ts:477-490`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/272/files#diff-310305ffeb6ab9fa1ee43274c0609a8023b9c6106a9fbd1c97b9847949ad34f6) - if the landmark path moved into `advanceAge` in the wrong order, English hooks would run in a different order or English age-up times would shift. Check that `advanceAge` runs after `onBuildingComplete` and before `markCompleted`, under the same guard - pinned by [`lib/aoe4-build-order/simulate-construction.test.ts`: runs onAgeAdvance before the landmark step is completed](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/272/files#diff-931beefa4ebab9be9fc87304a47e419919408db811cfc28f3b0a3bbdb947c500R211-R217)

Hotspot pins I checked by reading the assertions:
- research.ts guard and order: age-up.test.ts covers the completion-instant ages and markers, the onAgeAdvance view (`[true, true, true, null]`), a last-age wing with no fifth age, a picked tier below the age (no advance), and the second wing at the new tier.
- wait-detail.ts: the table covers a queued wing (null), another age, a non-age-up tech, a wanted age that is not the next one, earlier wing vs landmark both ways, and ties in both directions.
- simulate.ts landmark path: the new hook-order test, plus the existing "build hooks" and "ages" tests, which this diff leaves unchanged.

## What I reviewed

- Commit range: `af59624..ff9a156` (4 commits: bbf0acc, 106b7d6, f6b6349, ff9a156) on `sgs-266-wing-age-up`, base `origin/main` (merge base af59624).
- 32 files, +2341/-147 in total. The reviewable production change is +105/-47 over 10 files: `age-up.ts` (new), `effects.ts`, `engine-common.ts`, `model.ts`, `research.ts`, `schema.ts`, `simulate.ts`, `wait-detail.ts`, `step-annotations.ts`, `pages/apps/aoe4-build-order.tsx`. Excluded: tests, acceptance specs, docs, and the generated OpenAPI example (about 1800 lines).
- Checked against invariants A1 to A3:
  - A1: the last age comes from `AGE_NAMES`, not a new number.
  - A2: payment is unchanged.
  - A3: no randomness or clock.
  - S1 is not affected. PROJECT.md has no open questions, and the ticket's own open questions are `none`.
- Irreversibility: none. No schema or data migration. `unmodeled-age-up` was only an output enum value, so dropping it is a narrowing, and no stored record or base-branch reader uses it (search found no remaining uses outside the removed sites).
- Security and concurrency: nothing new.
- Stack check: single member, all four commits belong to this task, and its base is `main`.

## Non-blocking notes

- `advanceAge` now also guards the landmark path with a last-age throw. A landmark can never reach it: `LANDMARK_CLASS` only matches `age[1-3]_landmark`, and the `entry.age === state.age` guard keeps an age-3 landmark from firing at age 4.
- `wait-detail.ts` now value-imports `effects.ts`, which has only type imports, so it stays browser-safe. The import-allowlist test was widened to match.
- Wing research steps now appear in the step-table tech options, because `step-options.ts` lists every tech that is not rejected. The ticket intends this.

## Verdict
verdict: OPENED
pr: SGS-266 272 ff9a156d817939c3103c8f7c1c6bb11ee622a7ad new
