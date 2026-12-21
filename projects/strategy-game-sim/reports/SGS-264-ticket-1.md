# SGS-264 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-264-english-page-confirmed-labels.md

Summary: Chore, component aoe4-build-order, Milestone none, Priority low, Risk standard (A1 adjacent), LOC 0 business logic, Depends on none. It relabels the English hand values a single cited page states from `unverified: true` to `false` in `data/aoe4-build-order/rules/english.json`, and rewrites each `source` to name page, section and read date. The candidates are `startingState.units` (scout), `startingState.buildings` (capital-town-center) and the four `supply` rows. The implementer must re-read each page through the Fandom MediaWiki API, and it stops and reports `blocked` if the host is refused or a page contradicts a value. `age`, `resources`, `villagers`, `effects` and `upgradeTargets` stay `true`, because no single page states them. The ticket also updates the two tests that pin the `false` set and one docs sentence.

Chore check: `unverified` is read by no code (grep over app, lib and components found only the schema and model type), so the change alters no result, route output or rendered text. The launch Type is kept.

Test and doc search:
- `data.test.ts` ("hand-entered values", `ownerObserved`) and `data.acceptance.test.ts` (the `falseAt` pin) assert only the carry capacities are `false`. The ticket names both.
- The `docs/aoe4-build-order.md` Data sources sentence says supply and the starting state are labeled unverified, so the ticket updates it. The data README's "Hand-entered values" rule already allows `false` for a cited page, so it needs no edit.

Diagrams: none (single-component, no diagram required).

Open questions: none.

Overlap and lint:
- `ticket-lint --graph --spec` is clean after fixes. The first run's `sibling-overlap` warnings against SGS-261/262/263 came from the Scope text naming `origin/main` and the data README. I reworded Scope to drop both, and the warnings cleared.
- SGS-262 may still edit the data README, but this ticket does not name it.
- No open ticket edits `rules/english.json` or the two tests.

Judgement call for the owner: I kept `age` and `villagers` `true`. Their sources cite a forum and guides as well as a page. The owner can widen the candidate list later.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-264-english-page-confirmed-labels.md
risk: standard
questions: 0
