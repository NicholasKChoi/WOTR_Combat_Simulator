# SGS-239 ticket report 1

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-239-snapshot-cost-key-guard.md

Summary: "Refuse an unknown snapshot cost key in the refresh script and the data test". Feature, M15, component aoe4-build-order, standard risk, about 100 business-logic lines, no dependencies. It adds `SNAPSHOT_COST_KEYS` and `unknownCostKeys` to `snapshot-source.mjs`. It turns `refresh-snapshot.mjs` into an exported function (injectable fetch) plus a main guard, and the refusal prints `unknown cost key <key> on <kind> <id>` per hit, exits 1 and writes nothing. `entrySchema.costs` becomes `z.strictObject` with the seven keys, and `total` is required because all 153 shipped entries carry it (verified at origin/main). The criteria cover:
- the order of hits;
- the guard running after `filterEnglish`;
- the no-write refusal;
- usage-error exit 1;
- strict-schema `rejects` rows (an extra key and a missing `total`, both failing at the base);
- the shipped snapshot returning `[]`;
- the docs: data README table, steps 3 and 5 and exit 1, and the `docs/aoe4-build-order.md` "Game data snapshot" paragraph.

Diagrams: none (single-component, no diagram required).

Open questions: none.

Overlap: none with open tickets. The plan notes that outline B (the 17.1 refresh) edits `data/aoe4-build-order/README.md` too, and B depends on this ticket.

Lint: `ticket-lint.py --graph --spec` is clean after fixing the Invariants field (it now names the AoE4 Build Order Simulator entries A1 to A3), one path mention and one review-only criterion.

Deviations from the outline: the outline said to keep `total` optional if some entry lacks it. None lacks it, so the ticket makes it required.

Scratch checkout: none made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-239-snapshot-cost-key-guard.md
risk: standard
questions: 0
