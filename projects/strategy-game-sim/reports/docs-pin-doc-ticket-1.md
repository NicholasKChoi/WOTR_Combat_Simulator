# Report: SGS-234 ticket for the AoE4 UI doc pin mentions

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-234-ui-doc-chart-pin-mentions.md` (id SGS-234, next free after SGS-233).

Summary: Docs ticket, component aoe4-build-order, Milestone none, Risk low, Priority low, LOC 0. It removes the pin mentions from five sites in `docs/aoe4-build-order-ui.md` (the pop-cap mark sentence including the "pop-cap row keeps showing the pinned run's time" claim, the marker paragraph, the hidden-kinds list, the chart collapse paragraph, the zoom paragraph). The claims are based on `origin/main` (chart code has no pin; SGS-223 integrated). SGS-227's pin paragraphs (Key results, pin control, storage, pinned label, compare table, error-state sentence, rename sentence) are explicitly left to it.

Depends on: SGS-227 (same file, Rework 1 edits lines ~217 and ~248) and SGS-232 (also edits the file, prebuilt builds bar; added after ticket-lint warned `sibling-overlap`).

Lint: `ticket-lint.py --graph --spec` has no errors. Two `review-only` warnings stand: the criteria are on doc text, which no test can run, so the review-checked form is allowed.

Self-check items 1-15 and 17: n/a-style for a doc-only low ticket; items 2, 11 and 17 were met by the `pin` search over `docs/aoe4-build-order-ui.md` and `components/apps/aoe4-build-order`, `pages/apps/aoe4-build-order.tsx`, and every site is listed in Scope. The Invariants field was fixed to name the AoE4 entry after lint.

Flag: the line-135 sentence also says "The page draws one run, so one mark", which is untrue once sets are open. This is not a pin claim, so Scope says to correct only what the pin makes untrue and name other untrue clauses in the implementer's report.

Open questions: none. No diagrams. No graph row or BACKLOG.md edit made, as instructed.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-234-ui-doc-chart-pin-mentions.md
risk: low
questions: 0
