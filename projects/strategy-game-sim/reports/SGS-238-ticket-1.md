# SGS-238 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-238-poll-key-only-member-series-reads.md

Summary: Chore, component aoe4-build-order, risk low, about 10 test-only lines, no dependencies. In `acceptance/aoe4-build-sets-compare.spec.ts`, the key-only-member series item test reads series keys and path keys in two un-polled `evaluateAll` calls. Scope polls both reads together (`expect.poll`) so `owned` is never computed from mismatched snapshots. All other assertions are unchanged. Criteria cover the polled read, unchanged assertions, repeated single-file runs, and tsc and lint:dup.

Diagrams: none (one-line statement). Open questions: none. Overlap: none, no siblings.
Type: launch Chore, written Chore, no change.

Low-ticket self-check (spec-gate items 1-15, 17): item 2 (tests the change alters) ok, the only test is the one named; items 11 and 17 (docs, comments, rule statements) n/a, none affected (searched the repo for references to the spec file, none outside it); the remaining items ok or n/a for a test-only chore.

ticket-lint with --graph and --spec: no output, no errors or warnings.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-238-poll-key-only-member-series-reads.md
risk: low
questions: 0
