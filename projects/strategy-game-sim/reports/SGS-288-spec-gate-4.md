# SGS-288 spec-gate report 4

Read at origin/main after `git fetch`. SGS-286 and SGS-287 are not integrated, so their end state is taken from their tickets. `ticket-lint.py` exited 0 with no errors or warnings.

Both gaps from report 2 are closed by Re-spec 1:
- The Scope fixture rule now covers `ScoreBreakdown` and `SearchOutcome` literals. It names `cli-format.test.ts` (the `summaryLines` builder and the `noBestLines` call) and the `optimize.test.ts` budget-0 `toStrictEqual`.
- Criterion 12 now allows only the added new-field `null` values in whole-object literals, stated as a rule rather than a closed list.

I grepped the base for other sites that the new `behind` kind and the new outcome fields could break:
- The `Record`/kind consumers are `worker-protocol.ts` and `search-worker-handler.ts`. Both take the kind from `CandidateRejection['kind']`, and `rejectionTally` needs no change.
- `REJECTION_NAMES` is covered in Scope.
- `acceptance/aoe4-build-search-cli.spec.ts:138` expects the tally `['invalid','stall']`. It has no reference, so it is unchanged.
- The `SearchOutcome` literals in `cli-run.test.ts` and `examples.test.ts` are typed results of a search, not hand-built objects, so they are not affected.

Risk `high` is correct because `beats` is in the optimizer's decision path. Every hotspot has a criterion naming a test that fails when it breaks:
- the `beats` rules
- key order in `compareBehind`
- rejection precedence
- a single reference simulation
- budget neutrality
- `onReference` before `onCandidate`

## Notes

- "A reference text that fails `textToBuildOrder` here throws" has no test criterion. SGS-287 already rejects such text, so this is not blocking.
- Criterion 11 routes the `rejectionText` test through `candidateLine` or an exported function. That is workable as written.
- The markdown docs are deferred to the M22 docs ticket, which agrees with the design.

## Verdict
verdict: READY
