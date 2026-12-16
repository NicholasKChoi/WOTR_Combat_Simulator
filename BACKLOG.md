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
- **AoE4: optional spread of outcomes (several runs with a seed).** (milestone) Defer until the accuracy item above shows where
  the model is off. Recommended: milestone (defer), priority low. (discovery milestone 2026-11-13, discovery/milestone-20261113-1.md)

- (held: owner Q152 2026-11-22, criteria drafted in projects/strategy-game-sim/reports/m13-held.md) AoE4: import a build from, and export one to, the community overlay/guide format (AoE4_Overlay / aoe4guides JSON). Recommended: milestone, priority medium. The sim reads only its own JSON and paste format; first ticket should fetch a real RTS_Overlay export before designing the mapping. (discovery milestone 2026-11-20, standard; discovery/milestone-20261120-1.md)


- (milestone) AoE4: read a build like a guide: per-step worker split (F/W/G/S/builders from the existing `gatherers` samples), an age-up summary (time and villager count), and a two-way step and chart link. Priority: medium. Source: discovery milestone 2026-12-14, standard. Evidence: owner reference file field-macromindgg-english-2tc.md and IdleTC; `gatherers` in docs/aoe4-build-order-format.md:375 is not shown in the step table (docs/aoe4-build-order-ui.md:99-108); hover is row-to-chart only (ui doc:171). Report: discovery/milestone-20261214-1.md
- (milestone) AoE4 build-order page has no way to discover or select build-order sets the user does not own (e.g. a set an agent created); unowned sets are reachable only via a direct link. Add a browse/search surface listing unowned sets and let the user select one from the UI. (owner via session, 2026-12-15)
- (milestone) Add Abbasid Dynasty as a supported civ in the AoE4 simulator (milestone-sized). Abbasid has its own civ rules, unit/building costs, unique units, economic technologies, and a unique age-up mechanic via House of Wisdom wings (no landmarks). Likely requires updating the core data models (civ definitions, age-up model, tech/unit schemas) to support civ-specific rules and a non-landmark age-up path. (owner via session, 2026-12-15)
- [follow-up SGS-248] Extract the search-template test helper copied verbatim as `parsed()` in `lib/aoe4-build-order/search/optimize.test.ts` from `template()` in `template.test.ts` into a shared `test-helpers.ts`.
