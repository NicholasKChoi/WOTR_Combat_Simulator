# SGS-269 ticket report 1

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-269-berries-no-boar.md`

## Summary

"Abbasid berry bonuses, and no boar (`forbiddenNodes`, `unavailable-node`)". Component aoe4-build-order, Feature, M19, risk standard, about 90 business-logic lines. It depends on SGS-266 for the OpenAPI 2.13.0 version, for the removed `unmodeled-age-up` member of the issue-code union and enum, and for `catalog.ageUpTechs`. It touches the same union, enum and catalog interface, so the dependency is more than the version.

What the ticket covers:
- Two Abbasid `grantedBy: 'civ'` overlay rows. `berryGatherRate` multiplies by 1.25 and `berryCarryCapacity` adds 3.
- `berryCarryCapacity` joins `SUPPORTED_EFFECT_PROPERTIES` and the berry node's `capacityProperties` in `rules/base.json`.
- An optional hand-value `forbiddenNodes` field on `civRulesFileSchema` and `CivData`, `["boar"]` for Abbasid. I made it a hand value with `source` and `unverified`, as `startingState.buildings` is, because the design says every value carries a source (A1). The design's table types it as a bare `GatherNodeId[]`.
- `catalog.forbiddenNodes`, and the issue code `unavailable-node`.
- The catalog threaded into `nodeAt`. It runs from `stepUnion` (`rally`, `to`, `from`, `then`), `startSchema` (`start.rally`), `startVillagersSchema` (a key with count above 0) and `triggerSchema` (a `depleted` node). `inputs.nodeAmounts` is not checked, per plan Q11.
- Abbasid `catalog.nodes` and `catalog.finiteNodes` drop boar, per plan Q12. The `unknown-id` suggestion never offers a forbidden node.
- Docs, the OpenAPI enum and description, and existing tests that pin the old state.

Existing tests the ticket names as needing new expected values:
- `data.acceptance.test.ts`: the berry `capacityProperties` row.
- `abbasid-data.test.ts`: the "models no effects" test, and the hand-value count `toHaveLength(9)`.

Eleven criteria, each tied to a test over runnable code except the docs one.

Diagram: none. It is a single-component change outside the core loop, so the template's one-line sentence is used.

Open questions: none.

## Lint

`ticket-lint.py` printed no errors after I fixed three bare `rules/*.json` paths. Two warnings stand:
- `sibling-overlap` against SGS-267 on `ARCHITECTURE.md`, `data.ts`, `data-schema.ts`, `effects.ts`, `abbasid-data.test.ts`, the docs, the READMEs and `rules/abbasid.json`. I did not chain, as instructed. SGS-267 adds `techEffectOverrides` and the cost properties. This ticket adds `forbiddenNodes` and `berryCarryCapacity`. They are separate keys, separate array members, separate paragraphs and separate rows, so conflicts are mechanical. The one non-textual collision is the hand-value count in `abbasid-data.test.ts`, which the ticket flags as a mechanical rebase conflict.
- `review-only` on the docs criterion. It is text no test can run, so it keeps the review-checked form.

No scratch checkout was made, so there is nothing to remove.

## Overlaps and notes

- SGS-266 edits the issue-code union, the OpenAPI enum and description, and the `BuildOrderCatalog` interface. This ticket edits the same spots, hence the dependency.
- The `ARCHITECTURE.md` hit in the lint is only the "no row names what changes" statement. I did not list it as a file to edit.
- Hand-value `source` strings for the two berry rows are left to the implementer. With no readable page, the source cites the owner-approved M19 design and `unverified` is true.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-269-berries-no-boar.md
risk: standard
questions: 0
