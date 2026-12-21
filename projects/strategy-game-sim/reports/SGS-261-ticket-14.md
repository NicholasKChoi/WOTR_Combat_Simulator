# SGS-261 re-spec 3 (ticket author)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md

Both mechanical gaps from SGS-261-spec-gate-13 are folded in.
1. The full-size criterion (tagged respec 2 and respec 3) no longer asks for label tops to match. It now requires these three things:
   - The Civ select's computed font size equals the Build select's.
   - The Civ select's rendered height equals the Build select's.
   - The `Civ`, `Build` and duration labels each sit directly above their own control. This holds when the bar wraps.
2. Scope now lists `acceptance/aoe4-civ-select.spec.ts` as a NEW file, limited to the full-size case. It says the behavior cases are covered by the later `acceptance/aoe4-civ.spec.ts` (SGS-263). Out of scope was adjusted to match.

I appended `## Re-spec 3 - 2026-12-21`. There are no notes sections.

ticket-lint ran with `--graph` and `--spec` against origin/main and printed no errors or warnings.

Note on `design/M18.md`: it still says the select is "in the editor toolbar before the paste box". I did not edit it. The ticket places the select in the run bar after the Build select and the member picker.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md
risk: standard
questions: 0
