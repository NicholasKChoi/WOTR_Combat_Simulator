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
- (milestone) AoE4 build search: Optuna parameter search over build templates (milestone-sized). Add a long-lived Node JSON "evaluate one point" command (reads {template, point} lines, returns the score breakdown or rejection reason) over parseSearchTemplate, expandSearchTemplate, simulateBuildOrder and scoreSearchResult; a Python Optuna ask-and-tell driver (holes to suggest_int/suggest_categorical, #if blocks as conditional spaces, age deadlines and stall as constraints) that at least matches searchBuilds on the two shipped templates; then multi-objective (NSGA-II) Pareto output of military spend vs float, a robustness view (neighbor scores) of a best point, and each study saved with its template. Results are only as good as the sim (see the accuracy item) and are open-loop, with no opponent model. (owner via session, 2026-12-20)
- (milestone) AoE4 page Search: save the Search template (holes, ranges, score settings) with the named build or set so it can be reopened and searched again (API and schema change). Parts 1-4 of the 2026-12-20 Search readability item went into M20, which keeps the template per browser only; this part was deferred by the owner on 2026-12-22. M20's design names the seam: the template is one `composeSearchTemplate` string (design/M20.md, Extension points). (owner via session, 2026-12-20)
- (milestone) AoE4 build search: reference-build dominance ("never behind my build"). Let a search take a reference build (the build the player plays, ideally calibrated against a replay first; see the sim-accuracy backlog item) and constrain candidates to never fall behind it. (1) Native searchBuilds: a `#search reference` directive (the reference as paste text or a named build id) plus a curve grid (default every 10 s to the duration); record the reference's cumulative military spend, villager count, banked resources and age-up times on the grid. (2) A `behind` constraint: the max over grid times of reference military spend minus candidate military spend, and candidate age-up minus reference age-up per age; feasible when behind <= tolerance; rejected candidates carry their shortfall and, when none is feasible, the least-behind is reported. (3) Loosening: `tolerance <N> resources <S>s` and a protected window (`from <m:ss> to <m:ss>`) outside which the curve may dip. (4) A `gain` score: area between candidate and reference military spend curves, usable as the spend term. (5) In the Optuna/NSGA-II item already in the backlog: expose `behind` as the constraint value and (gain, mid-game average float) as the two objectives, so the feasible Pareto front is the set of builds that beat the reference outright. (6) Page Search view: pick the reference (the current build by default) and show each best candidate's curve against it. Method and caveats are written up in data/aoe4-build-order/README.md "Improving on a build you play". (owner via session, 2026-12-22)
