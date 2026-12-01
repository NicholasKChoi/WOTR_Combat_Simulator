# Simplify batch SGS-221..SGS-223

simplify-proof: sgs-221-build-set-api commit 636e34ce621379774616bac6c62fd9252fff079a

## Trimmed
- sgs-221-build-set-api: tip was 2cda75f8180ff0a1313835dd449b3b1061607ae9, final tip 636e34ce621379774616bac6c62fd9252fff079a (one trim commit, not pushed).
  Fixed:
  - dropped the unread `json` field from `checkBuildSetRequest` and its test assertion;
  - `buildSetReply` uses `isNamedBuildId` instead of a hand-rolled pattern test, so the unused `BUILD_SET_ID_PATTERN` import left the routes file;
  - removed comments that restate names (`BUILD_SET_MIN_MEMBERS`, `BUILD_SET_MAX_MEMBERS`, and the set-methods comment in `build-store.ts`).
  Checks: `tsc --noEmit`, `lint:dup` and `vitest run lib/aoe4-build-order` all passed (2124 tests passed, 15 skipped). No browser or e2e tests were run.

## Skipped (not trimmed, not rebased, not touched)
- sgs-222-use-set-runs (a696d2150395197f4079847d70ebd28dd2e6a1ac)
- sgs-223-charts-take-runs (7ab6c2efead7a107ea8c67a3e1ae6768f4813910)

## Findings not applied
- Larger refactors that change `BuildStore` or the route mechanism: key the store methods by kind and delete `editable-store.ts`; move shared editable code from `builds-routes.ts` into a neutral `editable.ts`; derive the per-kind texts and logs from a label; split `readOrDeleteEditable`.
- Test and helper parameterisation across the named and set kinds (`describe.each` in the blob-store, route and acceptance tests; shared `postJson` helpers).
- Shared 413 byte-limit helper in `saved-builds.ts`, and the `toOrderIssue` mapping.
- Hash and read overlap in `writeNextRevision`, and the extra blob read in `landed`. This is the old logic moved unchanged, and the check order is the contract.
- Trimming the remaining type doc comments in `build-sets.ts`.
