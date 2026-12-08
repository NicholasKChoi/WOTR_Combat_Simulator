# Backlog

Follow-ups noticed during work that are not yet tickets. `/code-factory:new-project` and milestone planning
pull from here; triage moves an item into a milestone or deletes it.

- (milestone) **AoE4 base gather rates are provisional.** Replace the unverified values copied from
  SichYuriy/aoe4-production-calculator with measured or citable ones, labeled with a patch. (owner, 2026-10-29)
- (milestone) **AoE4 English economy and Blacksmith tech gaps (owner review of rules/english.json, 2026-10-31).** Owner flagged
  wood and food gather upgrades, Wheelbarrow and the basic Blacksmith upgrades
  (https://ageofempires.fandom.com/wiki/Blacksmith_(Age_of_Empires_IV)) as missing; owner accepts them as follow-ups.
  Checked against `data/aoe4-build-order/aoe4world/english.json` on main 68e004a: wheelbarrow, crosscut-saw,
  lumber-preservation, horticulture, fertilization, survival-techniques, professional-scouts and all twelve Blacksmith
  techs plus siege-works are in the snapshot; `rules/english.json` holds only the hand-entered overlay. Real gaps:
  `double-broadax-2` is in the snapshot too (age 2, 50 food 100 gold, 45 s, wood gather x1.15; matches the owner's cost). (2) `forestry` effect is `unknown`, so
  the engine rejects it; (3) crosscut-saw's +5 wood carry is not modeled (SGS-014 known data gap); (4) Blacksmith
  techs are combat-only, so by the v1 coverage decision they cost resources and queue time but their effects are
  ignored. Decide whether a follow-up adds overlay rows for (2)-(3).

- (milestone) **AoE4 sim: measure accuracy against real games.** No M1-M9 criterion checks the simulator's timings against real
  play (e.g. age-up and unit-out times from pro-game replays or published builds). Wider than the existing
  provisional-gather-rates item above, which it would absorb. Recommended: milestone, priority high. (discovery
  milestone 2026-11-13, discovery/milestone-20261113-1.md)
- (milestone) **AoE4: show and track the game patch on every result and saved build.** The game patches about monthly (17.0 on
  2026-10-22) while the snapshot (17.0.12182) is refreshed by hand, so old saved builds silently change meaning. Signal that new data exists (owner Q166, 2026-12-08): the scheduled `AoE4 data freshness` workflow now fails on main (CI run 47934052067; upstream 17.1.12388 vs snapshot 17.0.12182; 14 changed entries: units crossbowman-3/-4, demolition-ship-2, handcannoneer-4, longbowman-2 to -4, monk-3; buildings archery-range-2, council-hall-1, stable-2; technologies armored-hull-3, arrowslits-2, shipwrights-4). The changes are not a chore: longbowman-2 goes from 40 food + 50 wood, 15 s to 105 oliveoil, 75 s (new cost key, likely Raiders of the North DLC) and monk-3 gains an oliveoil key; the owner expects the same for other civs. Complexities to solve: a new resource key through the cost model and build bars, effects.ts drift guard, builds.test.ts floors, README timings, saved builds changing meaning. Details: reports/chore-aoe4-data-refresh-ticket-1.md.
  Recommended: milestone (small), priority medium. (discovery milestone 2026-11-13, discovery/milestone-20261113-1.md)
- **AoE4: optional spread of outcomes (several runs with a seed).** (milestone) Defer until the accuracy item above shows where
  the model is off. Recommended: milestone (defer), priority low. (discovery milestone 2026-11-13, discovery/milestone-20261113-1.md)

- (held: owner Q152 2026-11-22, criteria drafted in projects/strategy-game-sim/reports/m13-held.md) AoE4: import a build from, and export one to, the community overlay/guide format (AoE4_Overlay / aoe4guides JSON). Recommended: milestone, priority medium. The sim reads only its own JSON and paste format; first ticket should fetch a real RTS_Overlay export before designing the mapping. (discovery milestone 2026-11-20, standard; discovery/milestone-20261120-1.md)

- (standalone chore) Priority: low. `components/apps/aoe4-build-order/set-open.test.ts:6` has an unused `formatBuildOrderText` import (already on main; found by SGS-226 review-12).
- (standalone bug) Priority: medium. **AoE4 results column overflows by 6 px at 1200 and 1280 px.** `components/apps/aoe4-build-order/results.module.css:6` `min-width: 30rem` (540 px) against a 534 px column gives a horizontal scroll on the default page now the Key results table shows without a pin; fits at 1800 px. [follow-up SGS-227]
