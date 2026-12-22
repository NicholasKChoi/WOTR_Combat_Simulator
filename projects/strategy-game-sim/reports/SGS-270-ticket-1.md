# SGS-270 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-270-golden-age-orchard.md`

## Summary

Abbasid CivRules: `ABBASID_RULES` in `lib/aoe4-build-order/abbasid-rules.ts` (new), registered in `CIV_RULES`. It holds the Golden Age gather and construction tiers, the Administration Wing boost x1.5, and the first-mill orchard (+`orchardFood` on a finite, not run-out berry stock). Also adds the `constructionModifier` hook, called in `startConstruction` and in `planAutoHouse`'s horizon with the walk excluded, and `state: EffectState` on `gatherRateModifier`'s and `constructionModifier`'s contexts (plan Q13). New overlay fields `goldenAge` and `orchardFood` (zod, `civRulesFileSchema`) with load errors. `classifyTechnology` treats `goldenAge.boostedBy` as an overlay row, so the administration wing becomes `supported` and loses its note (Q16). Component aoe4-build-order, Feature, M19, risk high, about 210 logic lines, Depends on SGS-266. 15 criteria: hook and tier rules, share flooring, the House of Wisdom condition, the Administration Wing, the orchard cases, planner horizon, hook contexts, schema and load errors, classification, the input through `simulateBuildOrder`, the simulate.test.ts export pins, docs. It also inverts `abbasid-data.test.ts:158`.

Diagram: one read/act/record flowchart (control loop change). No other diagram.

Open questions: none.

## Decisions the ticket made (mechanical gaps)

- `orchardFood` is a `HandValue<number>` (the design lists a bare number). `goldenAge` carries `source` and `unverified` on its own object. This keeps the "every hand value has a source" walk in `abbasid-data.test.ts` satisfied, as SGS-267 did for its rows. The walk's count (`toHaveLength(9)`) goes up by one for `orchardFood`.
- The construction modifier is evaluated when a construction starts and is fixed for that build. The design's call site, `simulate.ts:475`, is at start, so a tier reached mid-build does not change it.
- A tier with no rate of one kind keeps the lower tier's rate of that kind (the tier 2 construction tier keeps tier 1's gather rate).
- The orchard is keyed on `instance === 1` of `mill`, so it needs no hook state.
- `ARCHITECTURE.md` has no `civ-rules.ts` row, so only `lib/aoe4-build-order/README.md` gets an `abbasid-rules.ts` bullet. The plan named both.
- SGS-266's tests that pin the administration wing as `effects-unmodeled` with a `tech-effect-unmodeled` note are inverted here (a rule plus examples in Scope).

## Overlap with existing tickets

`ticket-lint --graph` warns `sibling-overlap` against SGS-267 on `data.ts`, `data-schema.ts`, `effects.ts`, `simulate.ts`, `houses.ts`, `rules/abbasid.json`, `abbasid-data.test.ts` (hand-value count), `docs/aoe4-build-order.md`, `data/aoe4-build-order/README.md`, `lib/aoe4-build-order/README.md` and `ARCHITECTURE.md`. The warnings stand by the manager's instruction: conflicts are mechanical and the tickets are not chained. The main spots are `houses.ts` (SGS-267 edits the house cost line, this ticket the horizon's build-time term) and the hand-value count. No work is thrown away by a later ticket. SGS-268 and SGS-269 were not written when I read the tickets directory.

## Lint

Run with `--graph --spec` against `origin/main`. After fixing two bare new-file paths there are no errors. Remaining: the sibling-overlap warnings above, and one `review-only` warning on the docs criterion, which is on text no test can run (docs sites), so it keeps its review-checked form.

## Self-check items

Not run for items 1 to 15 and 17: the ticket is `high` risk, so spec-gate runs the checklist.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-270-golden-age-orchard.md
risk: high
questions: 0
