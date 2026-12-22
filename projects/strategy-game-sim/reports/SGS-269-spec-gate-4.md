# SGS-269 spec gate (report 4)

Read at `origin/main` after `git fetch`. No scratch checkout was needed.

Lint: no errors. Warnings: `sibling-overlap` against SGS-267, SGS-268 and SGS-270, and the `review-only` warning on the docs criterion.

## Findings

- The one gap from report 2 is closed. The English-unchanged criterion now says the existing English unit and acceptance tests pass with unchanged assertions, and that English `catalog.forbiddenNodes` is `[]`. A test observes both.
- Re-checked at `origin/main` (af59624). The node-ref sites in `schema.ts` match Scope: `nodeAt` is called from `triggerSchema`, `stepUnion`, `startVillagersSchema` and `startSchema`, and `nodeRefIssue` has a fifth caller in `inputs.nodeAmounts`. Scope excludes that caller on purpose (inputs are not per civ).
- `inputs.trips` and `houseBuilderSource` also take node ids through `unknownNode`. They are inputs like `nodeAmounts`, so the same exclusion covers them. This is a Note, not a gap.
- The `nodeAt` choices are `FINITE_NODE_REFS` / `NODE_REFS`, so filtering forbidden nodes out of the suggestion is feasible.
- Items 3 to 12 and 14 to 17 are unchanged from report 2 and hold: no open questions, invariants A1 to A3 named, contract names match the design, about 90 LOC, no diagram needed, `On merge: none`, standard risk right, stale docs listed, validation through the existing zod schema, no throwaway work, and no exception clauses.
- The docs criterion is on text no test can run, so reviewer confirmation is allowed.

## Notes

- The sibling overlap (SGS-267, SGS-268, SGS-270) is in separate fields and rows of the shared files. The only predictable conflict is the `toHaveLength` hand-value count, which the ticket already calls mechanical. The tickets can run in parallel.

## Verdict
verdict: READY
