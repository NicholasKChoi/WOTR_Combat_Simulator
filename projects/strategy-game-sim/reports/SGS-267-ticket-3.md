# SGS-267 ticket report 3 (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-267-cost-effects.md`

## Summary

SGS-267, "Model technology cost effects, and fix Fertile Crescent and Agriculture with `techEffectOverrides`" (Feature, M19, component aoe4-build-order, risk high, about 110 business-logic lines, Depends on none). I re-specced it to fold in the four `[mechanical]` gaps from `reports/SGS-267-spec-gate-2.md`, checking each against `origin/main`:

- **Agriculture criterion (respec 1).** The criterion no longer claims a +15% net rate. `effectiveGatherRate` in `gather.ts` divides capacity by `capacity/rate + walk/moveSpeed + dropOff`, so the net rate rises by less than the rate multiplier. The criterion now states the rule: the farm's effective rate equals that formula with the base rate times 1.15, using inputs from `rules/base.json` and the simulation inputs. Berry and sheep rates stay as they are without Agriculture.
- **Payment criterion (respec 1), split in two.**
  - One criterion keeps a charge test per path: produce, default villager order, build, auto-house start, research.
  - A new criterion has one test per non-charge read, each failing on the raw cost:
    - the `reserve` of a waiting produce, build or research step, seen as what a non-villager `payOrder` payment leaves in the bank (`heldNeed` with `engine.reserve`);
    - the `payOrder` `need`, seen as the next wake time (`engine.needs` feeds `affordableAt`);
    - the `houseHold`, seen as what a step payment leaves in the bank;
    - `planAutoHouse`'s gather window, a case where the number of houses differs between the modified and the raw cost.
- **English criterion (respec 1).** It is now an outcome: the existing English build, golden-output and search tests pass with no expected value edited in the diff.
- **Docs.** Scope's `docs/aoe4-build-order.md` item gains two sites:
  - the "Farms and mill coverage" sentence "A farm costs its snapshot cost";
  - the "Coverage" technology bullet's supported-property list, "gather rate, carry capacity, move speed, production speed".

  The docs criterion (respec 1) covers both. I searched `docs/`, the READMEs, `components/` and `pages/` for "snapshot cost" and the property list and found no other site.

I added a `## Re-spec 1 - 2026-12-21` section. No branch exists, so no branch work is affected.

ticket-lint (`--graph`, `--spec` against `origin/main`) printed nothing: no errors and no warnings. That includes no `sibling-overlap` warning this run; spec-gate 2's Notes cover the earlier ones, which were judged parallel-safe.

- **Diagrams:** the existing read/act/record flowchart of the payment path. It is unchanged.
- **Open questions:** none.
- **Overlap:** none new. Per spec-gate's notes, SGS-266 and SGS-268 to SGS-270 edit separate hunks, and the only conflicts are mechanical, for example the `toHaveLength` hand-value count in `abbasid-data.test.ts`.
- **Self-check:** skipped, because this is a high-risk ticket and spec-gate runs it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-267-cost-effects.md
risk: high
questions: 0
