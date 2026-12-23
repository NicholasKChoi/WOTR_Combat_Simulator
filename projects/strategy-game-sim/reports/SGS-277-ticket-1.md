# SGS-277 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-277-search-template-storage.md`

Summary: "Keep the Search template through a reload", Feature, M20, component aoe4-build-order, risk standard, about 110 business-logic lines, no dependencies. A new `search-template-storage.ts` (`readSearchTemplate`, `writeSearchTemplate`, key `aoe4-build-order.search-template`, version 1) and `SearchPanel` restore on mount and a 500 ms debounced write of `composeSearchTemplate(form, body).text`. Criteria cover the storage round trip, version/corrupt/throwing storage, the Playwright reload of two hole rows and the body, debounce restart, no write on mount (a mount-time write would freeze the editor seed), half-filled rows per Q15, Copy build, and the two false doc statements in `docs/aoe4-build-order-ui.md`.

Diagrams: none (single-component).

Open questions: none. Overlaps: G also edits `search-panel.tsx` with D, E and F (different parts, mechanical per the plan), so no `Depends on`; `ticket-lint --graph` printed no `sibling-overlap` warning. Lint: no errors; one `review-only` warning on the doc criterion, which stands (text no test can run).

No scratch checkout was made. The old `.sh` scripts were missing, so I used `code-repo.py`.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-277-search-template-storage.md
risk: standard
questions: 0
