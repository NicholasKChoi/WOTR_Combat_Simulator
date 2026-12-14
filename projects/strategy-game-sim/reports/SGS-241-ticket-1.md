# SGS-241 ticket report 1

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-241-record-data-patch.md`

## Summary

"Record the game patch on saved builds, named builds and sets; OpenAPI 2.9.0" (Feature, M15, aoe4-build-order, Risk high, about 80 business-logic lines, no dependencies). Scope:

- `BuildOrderCatalog.dataPatch`, set from `data.source.patch`.
- An optional `dataPatch` (string, 1 to 32 characters) on `savedBuildSchema`, which `storedNamedBuildSchema` inherits, and on `storedBuildSetSchema`.
- `checkSaveBuildRequest` stamps it as the last key, so the id changes across patches.
- Set routes take `deps.dataPatch`, which the two set route files pass from `englishCatalog().dataPatch`.
- Rename keeps the stored value.
- `buildSetRequestSchema` stays strict.
- OpenAPI 2.9.0, the four pinned specs, and the format and model docs.

Criteria are unit tests of the catalog, schema, stamp, ids, routes and stored fixtures, plus the contract acceptance specs and `tsc`.

## Findings from exploring origin/main

- At the base, two existing contract acceptance specs assert "requires every property". They are the SavedBuild check in `aoe4-builds-api-contract.spec.ts` and the `SET_SCHEMAS` loop, which includes `BuildSet`, in `aoe4-build-sets-api-contract.spec.ts`. They would fail on an optional field, so Scope item 9 edits them. The outline did not list this.
- The `SaveBuildRequest` TypeScript type is `Omit<SavedBuild, 'version'>` and would silently offer `dataPatch`. Scope excludes it.
- `docs/aoe4-build-order.md` "Patch policy" and several statements in `docs/aoe4-build-order-format.md` become untrue. Each is named in Scope item 10.

## Diagrams

None. A single-component change outside the control loop.

## Open questions

none

## Overlap and lint warnings left standing

`ticket-lint` reports `sibling-overlap` with SGS-239, the cost-key guard ticket written in the same pass.

- **`docs/aoe4-build-order.md`**: SGS-239 edits the "Game data snapshot" paragraph and this ticket edits "Patch policy". These are different paragraphs. The plan records that conflicts are mechanical and gives the two outlines no dependency, so I kept Depends on `none` as launched.
- **`english.json`**: this ticket only reads it, in contract-spec assertions, and never edits it. The file is named in Scope for that reason.
- **`review-only` warning on the docs criterion**: it is on text no test can run, so it keeps the review-checked form.

## Self-check

`ticket-lint` ran with `--graph` and `--spec` against origin/main and printed no errors, only the three warnings above. SGS-241 is `high`, so spec-gate runs the item 1 to 17 check and no self-check was needed. There are no `Docs:` or `Proposed docs item` sections because this is a Feature. No scratch checkouts were made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-241-record-data-patch.md
risk: high
questions: 0
