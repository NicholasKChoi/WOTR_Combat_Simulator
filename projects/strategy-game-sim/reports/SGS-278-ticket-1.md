# SGS-278 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-278-set-browser.md`

Summary: "Browse sets dialog" (Feature, M20, aoe4-build-order, standard, about 300 LOC business logic). It adds the list client (`listBuildSets` in `build-set-client.ts`, a zod-parsed 200 body, a GET reply helper in `build-fetch.ts` so 429 and 503 carry the server's `{ error }`), the `SetBrowser` native dialog (`set-browser.tsx`, CSS module), the Browse sets button and props in `build-input.tsx`, and the page's open handler. The open handler runs the discard question and then `startOpenSet`, and it reuses SGS-274's remember path. Depends on SGS-273 and SGS-274. Criteria cover the client (unit), pure row and state rules (unit, Q10), the shared Tab wrap, a new Playwright spec (filters, Open, remembered after reload, My sets left out, paging, Enter sends no simulate request, focus, states, Open outcomes, layout at 1200, 1280 and 1800), docs and the typecheck and unit run.

Diagrams: one Mermaid flowchart (crosses the dialog, the route and the page).

Open questions: none.

Overlap and lint:
- `ticket-lint.py --graph --spec` exits with warnings only. `sibling-overlap` warnings against SGS-275, 276, 277 and 279 (`ARCHITECTURE.md`, `docs/aoe4-build-order-ui.md`, `acceptance/aoe4-page-search.spec.ts`, and `pages/apps/aoe4-build-order.tsx` for SGS-279) stand. The plan names those conflicts as mechanical (different doc sections, different spec files or sections, different page regions), the hub-file rebase path resolves them, and chaining the Search tickets to the set browser would add depth for no gain. The Browse sets text lands in the Build sets section and run bar paragraph; the Search tickets edit the Searching section.
- The `review-only` warning on the docs criterion stands: it is a doc criterion, which keeps its review-checked form.
- SGS-273 and SGS-274 are not implemented, so SGS-273's `build-set-list.ts` is named as "new there"; I read their tickets for names.

Choices the design did not fix (flagged for spec-gate):
- Every dialog open starts fresh (page 1, empty name, Any civ). The design is silent; kept simple and listed under Out of scope ("keeping the dialog's filters between opens").
- An Open that fails (set 404 or load failure) keeps the dialog open and shows the failure inside the dialog, since the page's load-error line sits behind the modal. The design only states the success path and the declined-discard path.
- The Tab wrap in `page-help.tsx` is shared by moving it to a module both dialogs import, extended to count inputs and selects, to avoid a copied helper (the review checklist blocks a copy); Page help's assertions stay unchanged.
- `data-testid` values `browse-sets` and `set-browser` are fixed in Scope for the Playwright criteria.

Self-check not required for a standard ticket (spec-gate runs it). No scratch checkout was made; code was read through `git show origin/main` (d758cfe).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-278-set-browser.md
risk: standard
questions: 0
