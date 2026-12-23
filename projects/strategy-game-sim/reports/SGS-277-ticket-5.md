# SGS-277 ticket report 5 (re-spec 2)

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-277-search-template-storage.md`

Folded in the one [mechanical] gap from spec-gate report 4. I did not re-explore, but I read `readHoleLine` and `formLayout` in `lib/aoe4-build-order/search/template-form.ts` at `origin/main` to word the case correctly. The gap's description is slightly off.

- A nameless row with several value words (`4..24 step 2`) comes back as a row named by its first word, holding the rest as values, with no body line and no issue. The gap describes this case correctly.
- A nameless row with a single value word (`5..10`) is rejected by `readHoleLine` because no values are left. It comes back as a body line, like a half-filled row. The gap did not mention this.
- A name holding a space follows the same split.

Changes:
- Scope's loss list has a new bullet for this case.
- The docs bullet for `docs/aoe4-build-order-ui.md` names the case.
- Criterion 8 has a new `(respec 2)` case.
- Criterion 11 lists the nameless or multi-word-name row.
- A `## Re-spec 2 - 2026-12-23` section is appended.

The ticket states the code's behavior and does not change the form code.

Lint: no errors. The `sibling-overlap` warnings (SGS-276, 278, 279) and one `review-only` warning on the docs criterion stand, as in report 4. The overlaps are textual only and resolve at rebase. The docs criterion is prose, so review checks it.

Open questions: 0. No diagram. Ticket type, risk (standard) and size are unchanged.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-277-search-template-storage.md
risk: standard
questions: 0
