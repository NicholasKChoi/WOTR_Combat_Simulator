# SGS-272 spec gate (run 2)

ticket-lint against origin/main: no errors, no warnings (exit 0).

Checked against origin/main (7069ba2):
- `data/aoe4-build-order/rules/abbasid.json` `techEffectOverrides["fertile-crescent-2"]` holds one `woodCost` row on the six buildings, as the ticket says; its source text says "not checked in game".
- The three tests the ticket names exist and pin the wood-only behavior: `engine-common.test.ts` "after Fertile Crescent" (asserts `{...cost, wood: 0}` equals raw for town-center), `abbasid-data.test.ts` line 265-269 (pins the row list), `acceptance/aoe4-abbasid-cost-effects.spec.ts` line 70 (`280 + 300`) with the stone comment.
- Searched lib/aoe4-build-order tests and acceptance specs for other pins of a town center stone price or Fertile Crescent results: none beyond those. `builds.test.ts` Eco Wing 2TC tests assert Feudal within tolerance, all steps started, second town center completed before 420 s; a cheaper town center cannot break these, and the ticket covers them with a stop rule.
- Docs: `docs/aoe4-build-order.md` line 128 and `data/aoe4-build-order/README.md` line 361 (and table row line 12) are the stale statements; all are in Scope. No other doc found stating the discount's resources.
- Items 7, 8, 9, 10, 12, 14, 15, 16, 17: no issue (data-only row, standard risk, no criticalPaths symbol touched, no exception clause added, no open questions, On merge `none`).

## Notes

- Criterion 7 says existing tests keep their assertions apart from the three named, while Scope allows a moved Eco Wing 2TC timing assertion to take the engine-returned value. Harmless; the Scope rule governs.
- The acceptance step moves three villagers to stone before the town center; the implementer should confirm the cheaper price keeps the payment indices in that spec unchanged (the run of the spec alone covers this).

## Verdict
verdict: READY
