# SGS-261 ticket report 1

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md`

## Summary

"Add the civ select and pick the page's catalog by the text's civ, per member in sets". Feature, M18, component aoe4-build-order, risk standard, about 130 business-logic lines. Depends on SGS-258, SGS-259, SGS-260. Covers M18.3 (picker, sets mix civs, saves keep the civ on the page) and the UI-doc part of M18.5.

The ticket has these scope items:
- `PageProps.catalogs` built from `civCatalog(civ)` for every `CIV_IDS` entry.
- A new `civ-select.tsx` with `CivSelect` and a pure `withCiv(text, civ)` rewrite.
- The select placed in the run bar after the Build select and the member picker, disabled while a set is open or a load is busy.
- The auto-run controller and `useSetRuns` taking per-civ `catalogs` and converting each text by `textCiv(text)`.
- Updates to `docs/aoe4-build-order-ui.md`.

Criteria are unit-level:
- a `withCiv` table;
- `CivSelect` and `BuildInput` static renders;
- auto-run controller conversion per civ;
- a mixed-civ set controller;
- JSON-serializable catalogs for both civs;
- two review-checked criteria (page behavior and docs).

Playwright is left to SGS-263 (outline F).

## Decisions I made that the caller should know

- **Auto-run seam (not in the outline).** `createAutoRunController` is created once with one catalog. The page calls `flush(newText)` in the same handler that sets the text, before any re-render. A hook that only swaps the catalog by civ at render time would convert the new text against the old civ. So `AutoRunDeps`, `settledFields`, `initialAutoRunState` and `useAutoRun` move to per-civ `catalogs` selected by `textCiv(text)`. A criterion covers a flush from an English controller to an Abbasid text. This touches `auto-run.ts` and `use-auto-run.ts`, which the outline did not list. The existing `auto-run.test.ts` and `use-set-runs.test.ts` change only in the deps they pass.
- **`withCiv` rule (derived, not in the design).** It removes every line whose first token is `civ:`, including misplaced, duplicate and unknown-id lines. It then puts `civ: <id>` first for a non-English civ. Reason: replacing only the accepted line would leave a stray `civ:` line that makes the select snap back to English. The glued `civ:abbasid` is not a civ line and stays, as in the parser. If the owner prefers a gentler rule, it is a one-sentence change.
- **Select disabled when busy as well as when a set is open.** This matches the Build select and the duration field. The design says only "disabled while a set is open".
- **Static props use `civCatalog(civ)`** from SGS-259, so the cache is shared. A test checks that both catalogs survive a JSON round trip, because Next refuses `undefined` props. This is listed as an unverified assumption.
- **Saves, links, named builds and sets** need no new code. `linkEntry` and `namedEntry` go through `formatBuildOrderText`, and SGS-260 makes it emit the `civ:` line. The ticket asks the implementer to verify this and record any gap.

## Lint and searches

- Searches run over tests, acceptance specs and docs for `catalog`, `createAutoRunController`, `createSetRunsController`, `useSetRuns`, "English catalog" and the run-bar Tab order. The sites found are listed in Scope: `auto-run.test.ts`, `use-set-runs.test.ts`, and the `docs/aoe4-build-order-ui.md` sentences.
- `acceptance/aoe4-split-tab-order.spec.ts` asserts the Tab order only as a subsequence, so the new select does not break it.
- `ticket-lint.py --graph --spec` exits 0 with no warnings. The first run flagged `civ-catalog.ts` as missing at the base, since it is SGS-259's new file. I reworded to "the new `civ-catalog` module (SGS-259)".
- Diagrams: none (single-component, outside the core loop).
- Overlap with open tickets: none on the same files. SGS-260 owns `parse-text.ts`, `text-to-build.ts`, `search-worker-handler.ts` and `search.worker.ts`. This ticket does not edit them.
- No Playwright and no Open questions.
- No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md
risk: standard
questions: 0
