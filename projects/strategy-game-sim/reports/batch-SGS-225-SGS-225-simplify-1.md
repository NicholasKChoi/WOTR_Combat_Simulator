# Simplify report: sgs-225-open-build-set

Ran /simplify (4 parallel agents: reuse, simplification, efficiency, altitude) over `origin/main...HEAD` in the task checkout.

## Applied (commit 867174e06fa485b9eda0bcd36216c3260493a1f9)
- `acceptance/helpers.ts`: added `openBuildSetLink` beside `openSavedBuild`; `aoe4-build-sets.spec.ts` and `aoe4-build-sets-compare.spec.ts` import it instead of each defining the same `openSet`/`openSetLink`; dropped the compare spec's now-unused `status` local.
- `acceptance/helpers.ts`: `postBuildSet` takes optional headers; `createSetAs` calls it instead of hand-rolling `request.post`.

Checks after the change: `npx tsc --noEmit` clean; `npm test` 106 files passed, 1 skipped (3453 tests passed, 15 skipped, the known live-blob skips). No browser or e2e tests run.

## Skipped
- Single selection model for `openSet`/`selected`, one kind-to-key table in `build-query.ts`, sets as their own entry kinds instead of `shared?`, unified load-by-kind path: structural redesigns of shared page and library code, beyond a quality trim and risk behavior change.
- Merging the two `storage` listeners / `useStorageReread`, merging `SET_*_ERRORS` with `LOAD_ERRORS`, `LoadedEntry` alias, dropping `OpenSet` for `OpenedSet`, picker null-prop cleanup: touch page behavior and effect wiring; left as is.
- Skipping the redundant simulate on member switch, memoizing picker members, deriving ids from `entries`: behavior or timing changes the acceptance specs assert on.
- Acceptance spec test tables (layout trio, Save copy pair) and shared `seedStorage` move: larger test rewrites needing browser runs to verify, which this role may not run.

simplify-proof: sgs-225-open-build-set commit 867174e06fa485b9eda0bcd36216c3260493a1f9

Final branch tip: 867174e06fa485b9eda0bcd36216c3260493a1f9 (was abe36787967701c730109dc3da9ee8f06c30ce55). Nothing pushed.
