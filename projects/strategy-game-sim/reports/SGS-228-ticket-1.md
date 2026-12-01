# SGS-228 ticket report 1

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-228-set-upgrade-dot-specs.md

Summary: "Upgrade-dot rings and tier texts for set members, on the set fixture". Type Feature, M14 (M14.2, M14.4), component aoe4-build-order, Risk low, test-only. It edits only `acceptance/aoe4-units-chart-upgrade-dots.spec.ts`, so business-logic LOC is 0 and the spec is about 250 lines. Depends on SGS-225, which supplies `createSetFixture` and the `?s=` open path. SGS-223's end state (`chart-run-upgrade-dot`, `chart-run-upgrade-tier`, `runKey`) is used by name.

Criteria cover:
- Rings on the member's `m2:` line, with fill, stroke, dash and size.
- The O1 active-member switch: filled dots follow the active member, rings follow "not active", and a position-based rule would fail.
- A member that ends before the upgrade.
- The rising-line upgrade.
- Hiding by legend item or by marker kind, and the Buildings view.
- Zoom excludes or includes the upgrade.
- A ring and a filled dot at a shared point (ring before and larger).
- Ring tier texts (fainter, inside the plot, no overlap).
- Layout reads in one evaluate under poll.
- Pre-existing non-pin cases unchanged.

Scope also tells the implementer to replace pinned names left in the spec's own helpers (`readDots`, `tiersMatchDots`) and to drop unused `PINNED_*`/`loadPinned`.

Diagrams: none (single-component, test-only).

Open questions: none.

Overlap and notes:
- SGS-223 edits the same spec file (it deletes the pinned cases). SGS-225 depends on SGS-223, so the dependency reaches it transitively. Lint printed no `sibling-overlap` warning.
- The outline said the fixture uses two builds. The "ends before the upgrade" case needs a pair whose active member's duration is derived in the spec from the longer member's simulate reply. The ticket allows several small sets in `beforeAll` and lets the implementer merge cases onto one set.
- No Playwright run was done, because the ticket is new and SGS-225 has no branch.
- The ticket quotes no timings or counts.
- Ring titles are not pinned, because SGS-223's Scope does not define them.
- `ticket-lint --graph --spec` exits 0. It first flagged the Invariants field for the `lib/aoe4-build-order/builds.ts` pointer; I now name the AoE4 invariant there.

Low-ticket self-check: the test, docs and rule searches were done. No doc or test is made untrue, and the ticket says so. All other spec-gate items were not individually enumerated beyond the lint.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-228-set-upgrade-dot-specs.md
risk: low
questions: 0
