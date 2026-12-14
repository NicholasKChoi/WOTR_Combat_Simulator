# SGS-245 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-245-council-hall-unit-discount.md

Summary: "Charge units produced at the Council Hall their discounted cost". Bug, component aoe4-build-order, Milestone none, Priority medium, Risk high (it changes what the payment checks in `simulate.ts` and `engine-common.ts` charge), about 40 lines of business logic. Depends on SGS-243, because it edits `simulate.ts`, `docs/aoe4-build-order.md` and `lib/aoe4-build-order/README.md`. SGS-241 and SGS-242 also edit the docs and README, and SGS-243 depends on both, so waiting on SGS-243 covers all three.

Root cause: `costOf` in `engine-common.ts` reads only `entry.costs` and takes no producer. The snapshot already carries the 17.1 discount as `productionVariations` rows with `venue: council-hall` on the longbowman, crossbowman and handcannoneer tiers. Each row is exactly 90% of the base cost, and its time and popcap match the base. Nothing reads those rows. `snapshot-change.test.ts` pins the field as unread, so no test caught the gap.

Fix chosen: read the snapshot variation row for the producing building (data-driven, no 0.9 constant in code or rules). The producer is passed at every unit-payment site, so the check, reserve, house hold and payment use one amount. The BACKLOG item named `english.json` and `builds.ts`, but neither needs a change.

Criteria cover:
- Council Hall versus archery range cost for the same unit.
- The cost is read from the data (a changed row moves the result).
- Check, reserve and pay agree, and A2 holds.
- Multi-count produce steps.
- Time and popcap are not taken from the variation row.
- Schema validation of the new field.
- The pinned `ENG 1TC Council Hall` result moves and the production floors still hold.
- Test edits are limited to those that depend on a Council Hall unit's cost.
- Docs and comments are updated.

Scope forbids silent retuning: if the cheaper units break a floor or the floating cap for `ENG 1TC Council Hall`, the implementer reports a blocker.

Diagram: one flowchart of the read, act, record path.

Open questions: none.

Lint: `ticket-lint.py` shows no errors. It shows one `review-only` warning on the docs and comments criterion. That criterion is about doc and comment text no test can run, so it stands.

Overlap and notes:
- The Council Hall "+100% faster" production speed is also unmodeled. It is out of scope, because `docs/aoe4-build-order.md` already lists it as "Later". File a separate item if wanted.
- The pinned `ENG 1TC Council Hall` hash and time in `simulate-house-gate.test.ts` will change.
- The `snapshot-change.test.ts` unread-fields test changes, because `productionVariations` becomes read.
- SGS-244 touches only `builds.test.ts`, so there is no overlap.

Not run: no mutation or command criteria were executed. I wrote no criterion that names a search or mutation command.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-245-council-hall-unit-discount.md
risk: high
questions: 0
