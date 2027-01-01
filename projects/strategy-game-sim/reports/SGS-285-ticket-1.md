# SGS-285 ticket report

**Ticket**: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-285-help-accuracy-section.md

**Summary**: "Say in the help dialog and the docs how close the simulator is to published guides". Component aoe4-build-order, Feature, M21, low risk, about 40 lines of business logic. Depends on SGS-284, which commits `summary.json` and edits the same two docs. Covers the page and accuracy-docs part of M21.6. It adds a last `help-accuracy` section fed by `summary.json`, moves the section count from 7 to 8 in the existing tests, and updates the model doc, UI doc and data README.

**Diagrams**: none required.

**Open questions**: none.

**Overlap**: `docs/aoe4-build-order.md` and `data/aoe4-build-order/README.md` are also edited by SGS-284 (and the README by SGS-280), all ordered through Depends on. No open ticket in this pass edits `page-help.tsx`.

**Choices beyond the design's text**:
- The section presents `patch` as the game data's patch, not the guides' patch, since the guides span several patches.
- The docs give the rule and point at `summary.json`; they do not quote counts, misses or the patch number, which go stale on a refresh.

**Lint**: `ticket-lint.py --graph --spec` exits 0 with no warnings.

**Self-check (low risk, spec-gate items)**:
1. ok (paths from sibling tickets are marked new)
2. ok (searched unit and acceptance tests; the section-count tests are covered by Scope's rule; no page-wide text locator collides)
3. ok
4. ok (A1, A2, A3)
5. ok (`help-accuracy`, title, `GuideSummary` fields and `summary.json` match design/M21.md and SGS-283)
6. ok
7. n/a
8. ok
9. ok (`none`)
10. ok (low: no public surface, under 100 lines; the Invariants field lists A1-A3 only because their paths match, and the change does not touch what they guard)
11. ok (three docs listed; no `ARCHITECTURE.md` or README statement becomes untrue)
12. n/a (`summary.json` is a committed file written by the repo's own command, not user input)
13. ok (quoted test names and `SECTION_COUNT` match the base; each test criterion fails at the base, where the section does not exist)
14. ok
15. ok (`none`; the JSON import is exercised for real by the acceptance test)
17. n/a (no rule exception)

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-285-help-accuracy-section.md
risk: low
questions: 0
