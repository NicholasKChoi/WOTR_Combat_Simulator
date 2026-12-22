# SGS-267 spec-gate report 4

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-267-cost-effects.md` (Feature, M19, risk high, Depends-on SGS-266). Re-check after re-spec 1 (earlier gate: `reports/SGS-267-spec-gate-2.md`). Code read at `origin/main` with `git show` and `git grep`. SGS-266 has no branch yet, and its hunks (`classifyTechnology`, `complete`, `advanceAge`) do not overlap this ticket's. No scratch checkout was made, so there is nothing to remove. `ticket-lint.py` printed no errors and no warnings.

## Earlier gaps, re-checked

- **Agriculture criterion.** It now states the trip-cycle rule: the farm's rate is the formula evaluated with base rate x 1.15, and berry and sheep stay unchanged. It does not assert +15% net. `effectiveGatherRate` exists in `gather.ts`. The gather target is `{baseId: villager}`, so the override's `farmGatherRate` selecting `villager` is evaluated. Base `rules/base.json` lists `farmGatherRate` in the farm node's `rateProperties`. Closed.
- **Payment criteria.** The charge paths and each non-charge read have their own criterion: the reserve for produce, build and research, the `payOrder` need, `houseHold`, and `planAutoHouse`. Each names an observable. Closed.
- **English criterion.** It is now an outcome. Closed.
- **Doc sites.** "A farm costs its snapshot cost" (`docs/aoe4-build-order.md:462`) and the Coverage bullet are in Scope. Closed.

## Checked and fine

- **Scope names match the code.** Every `costOf` call site in the engine is in Scope: `simulate.ts` 392, 423, 473, 526, 649, 734, `research.ts:57`, and `houses.ts:44`. The remaining `.costs` reads in `lib`, `components` and `pages` are popcap and time only. `payCost` already floors the bank at 0, so criterion 4's clamp test is the one that can fail.
- **Snapshot facts hold.**
  - Costs: villager 50 food, house 50 wood, town center 400 wood, farm 75 wood.
  - `fertile-crescent-2` carries a mis-coded `foodCost`.
  - `agriculture-3` carries `foodGatherRate` on `villager` and `farm`.
  - `preservation-of-knowledge-2` selects `class [['technology']]`.
  - `improved-processing-4` has the `unknown` property.
  - `fresh-foodstuffs-2` is a x0.6 `foodCost` on `villager`.
  - `dock`, `mill`, `lumber-camp`, `mining-camp`, `house` and `town-center` are the baseIds.
- **Existing-test search.** No Abbasid test pins `rejectedTechs` for these three techs. `schema.test.ts` Abbasid tests cover only age-ups. English `unsupported-tech` lists are unchanged, and no English tech has a cost property. The `effects.test.ts` property sets and `data.test.ts` overlay-row check are unaffected. The export-count source-shape tests pin `simulate.ts`, `civ-rules.ts` and `houses.ts`, not `engine-common.ts`, so the new export is safe. The `engine-common.ts` literal check (0, 1, `1e-9`) is real at `simulate.test.ts:870`. The `abbasid-data.test.ts` `toHaveLength(9)` is named in Scope.
- **No throwaway overlap.** No other open ticket adds `techEffectOverrides` or `modifiedCostOf`. SGS-268 and SGS-269 only mention these techs to avoid them.
- **Contracts.** `modifiedCostOf`'s signature matches `design/M19.md`. The per-row `source` and `unverified` on override rows deviates from the design table's `SnapshotEffect[]`, and Scope explains why.
- **Hotspots.** Each high-risk hotspot has a failing test criterion: per-unit-before-count order, the clamp, the type-as-class rule limited to cost targets, the loader not mutating the snapshot, each payment path, and each reserve, hold and need read. The mid-wait cost tech is covered by criterion 11 (the wait-ends-at-completion case).
- **Risk, Invariants (A1-A3), On merge, Unverified assumptions, Diagram and Open questions** are consistent. There is no exception clause (item 17).

## Notes (non-blocking)

- The `abbasid-data.test.ts` hand-value count pin (`toHaveLength(9)`) is a literal that every M19 ticket editing `abbasid.json` rewrites, so rebases conflict mechanically. Consider replacing it with the rule the per-object assertions already prove.
- `modifiedValue` rebuilds the active-effect list on each call, and cost reads call it four times each at every instant. The implementer may skip the cost loop when the state has no cost-property effect. This is performance only, and English results are unaffected either way.
- Criterion 4's "no payment makes a bank negative" already holds at the base because `payCost` floors at 0. The clamp test is the part that can fail.

## Verdict
verdict: READY
