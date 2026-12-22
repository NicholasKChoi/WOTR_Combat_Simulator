# SGS-267 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-267-cost-effects.md

Summary: "Model technology cost effects, and fix Fertile Crescent and Agriculture with `techEffectOverrides`". Feature, M19, component aoe4-build-order, risk high (payment checks in `simulate.ts`/`engine-common.ts` are criticalPaths). About 110 lines of business logic. No dependencies. It adds the four cost properties and `modifiedCostOf`, which includes the entry type as a cost-target class (owner answer to Q6), clamps at 0 and applies no rounding (Q7). Every payment, reserve, hold and planner site moves to it. It adds `techEffectOverrides` (schema, `CivData`, loader) and two Abbasid rows: Fertile Crescent as woodCost x0.7 on house, mill, lumber-camp, mining-camp, dock and town-center; Agriculture as farmGatherRate on villager. It also fixes the docs and READMEs made untrue. 14 criteria, each naming the case a test must catch. Fresh Foodstuffs keeps its -40%. `ticket-lint --graph --spec` exits 0 with no warnings.

Diagram: a Mermaid read/act/record flowchart of the payment path.

Launch Type was Feature and the written Type is Feature, so no retype.

Open questions: none.

Overlaps: none with written tickets. B may conflict mechanically with the other M19 tickets (A, C, D, E) on `rules/abbasid.json`, `CivData`, `civRulesFileSchema` and the docs. I set no dependency, as instructed.

Resolved ambiguities (stated in Scope, not asked):
- The design's table types `techEffectOverrides` as `Record<entryId, SnapshotEffect[]>` but also says each value carries `source`. I gave each effect row its own `source` and `unverified`. `abbasid-data.test.ts` walks every object with a `value` key and asserts those fields. A hand-value wrapper whose `value` is an array of effects would fail that walk.
- That test pins the hand-value count (`toHaveLength(9)`). Scope tells the implementer to update it. Sibling M19 tickets add rows too, so a rebase conflict there is mechanical.

Findings worth knowing:
- Preservation of Knowledge's snapshot has goldCost, foodCost and woodCost effects only. `stoneCost` is supported for completeness.
- The Abbasid snapshot has no `technology` class, but `building` already appears as a class on entries. Adding the type is harmless there.
- English snapshot technologies have no cost effects, so English output is unchanged. The ticket has a test that loops the English data to prove it.
- `modifiedValue` rebuilds the active effect list on every call, and cost evaluation calls it four times per cost. Search runs may slow down. I did not add a criterion for it; the implementer or review may want to check it.

I did not use a scratch checkout. Every read was by `git show origin/main:<path>` (origin/main = af59624).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-267-cost-effects.md
risk: high
questions: 0
