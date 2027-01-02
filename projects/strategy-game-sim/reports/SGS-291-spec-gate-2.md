# SGS-291 spec-gate 2

Lint: ticket-lint exited 0 with no errors or warnings. Read at origin/main; SGS-288 and SGS-289 are not integrated, so I checked them against their tickets and design/M22.md.

## Notes

- Scope files exist at the base: `worker-protocol.ts`, `search-worker-handler.ts`, and `search-run.ts` (`EMPTY_PROGRESS` at line 35). The `insertBest` shape, `snapshot()`, and the `parseSearchTemplate` call match the ticket's description.
- Names match the design Contracts: `SearchProgress.reference`, `.leastBehind`, `BestRow.curves`, `onReference`, `onCandidate(candidate, curves)`, and `compareBehind`. `templateOf(text, options?)` comes from SGS-287 and `behind` from SGS-288.
- Behind-only by `rejection.kind === 'behind'` agrees with SGS-288's rejection precedence (`invalid`, `age`, `stall`, `behind`). Placing a new candidate after every row it ties with gives the design's tie rule, earlier index first.
- Every fixture literal that needs the new fields is covered by the ticket's rule for existing tests and its list of examples.
- Item 16 does not apply (standard risk, and no `criticalPaths` symbol is touched).
- The ticket leaves `On merge` as `none`. It adds no command, harness, or design doc, so that is right.
- No spec gaps.

## Verdict
verdict: READY
