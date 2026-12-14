# SGS-240 ticket report

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-240-snapshot-refresh-17-1.md`

Summary: "Refresh the English snapshot to patch 17.1.12388", component aoe4-build-order, Feature, M15, Risk high (it changes data the engine reads), about 10 lines of business logic (a test pin and a README statement) plus a regenerated data file. Depends on SGS-239 (the cost-key-guarded refresh script, and both edit the data README). Criteria cover: the snapshot's commit, patch and patchSource; freshness exit 0 at the tip; the list of changed entries matching the design; the cost-key guard and strict schema still passing; no simulated result moving (existing tests unchanged); the README patch statement.

Facts verified 2026-12-14 (Node `fetch` with `NODE_USE_ENV_PROXY=1`):
- Upstream `aoe4world/data` HEAD is `4152ba70724e8561c919032e6f0d3c5fbbd26c59`, "Updated to patch 17.1.12388", 2026-12-07.
- Patch-notes URL `https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/` returned 200, titled "Age of Empires IV - Patch 17.1.12388", and contains `17.1.12388`.
- The ticket carries the sandbox network note: `NODE_USE_ENV_PROXY=1` and the hosts `api.github.com` and `raw.githubusercontent.com`.

SGS-239 names: its ticket fixes no name for the exported refresh function (left to the implementer). SGS-240 does not depend on one: it runs the script's unchanged command line. It relies on SGS-239's exit 1 and no write for an unknown cost key, and on `unknownCostKeys` and the strict `costs` schema tests.

Diagrams: none (single-component data change).

Open questions: none.

Overlaps:
- SGS-239: same README file, handled by Depends on.
- SGS-241 (the `dataPatch` ticket): lint warns `sibling-overlap` on `aoe4world/english.json`. It stands: SGS-241 only reads `source.patch` from that file (its criterion derives the expected value from the file, not a literal), so the two can run in parallel.

Self-check: not applicable (risk high; spec-gate runs it). Lint: `ticket-lint.py --graph --spec` exit 0 with the one warning above.

No scratch checkout was created.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-240-snapshot-refresh-17-1.md
risk: high
questions: 0
