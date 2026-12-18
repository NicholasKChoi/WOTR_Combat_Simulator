# SGS-255 ticket report

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-255-search-view.md`

## Summary

"Add the Search view's run controller, best-so-far table model and panel". Feature, M17, component aoe4-build-order, standard risk, about 215 lines of business logic (panel JSX, handlers, CSS and tests excluded). Depends on SGS-253 and SGS-254. It covers M17.1 for the page side of the worker run, the panel and the live table.

- `search-run.ts` is the controller state machine. The `#search`-line body check (Q1) lives there.
- `search-table-model.ts` builds the rows and header text (Q8).
- `SearchPanelView` and `SearchPanel` are the panel. The view is split out so the unit layer can render state-dependent parts. The panel is always-mounted-ready, with `onRunningChange` and dispose on unmount (Q5).
- `BEST_ROWS` is re-exported from `worker-protocol.ts` (Q7).
- The panel is not mounted here.
- Apply and Add to set only call props.

Diagram: one state diagram, for the controller. The change does not cross components in a way that needs a flowchart.

## Deviations and additions to the design

- **`parseTemplateSeconds` (new export in `search/template.ts`).** The design's `SearchRunState.template.durationSeconds` has no source. No worker message carries it, and copying the time grammar would break the "no copied helper" rule. The ticket adds a tiny shape-only export built on the module's existing `seconds`. This touches `template.ts`, which SGS-253 also edits, so the dependency on SGS-253 covers the overlap.
- **Extra state fields.** `template.form` (the form copy kept at Run) is added to `running`/`done`/`stopped`, and `template` to `failed`. The design's table row says "the controller keeps that copy with the state", but its contract lists no such field.
- **`name` in Add to set.** `onAddToSet`'s `name` is the form name at Run, possibly empty. The `<selected label> search best` fallback and the 100-character cut are left to SGS-256, because the label is known only to the page.
- **Budget before the first progress.** The empty progress has `budget` 0 until the first progress arrives. The table omits "of <budget>" until then.
- **Page duration is whole seconds.** The page's duration is a whole-seconds string, not m:ss. The panel prop is `durationSeconds: number | null`, converted with `formatMinSec` for the prefill. Invalid duration gives 20:00.

## Unit layer limits

Effects (dispose on unmount, `onRunningChange` timing) and button presses are not testable under `renderToStaticMarkup`. No criterion claims them. The ticket defers behavior on the mounted page to SGS-256's acceptance spec.

## Checks

- `ticket-lint.py --graph ... --spec ... origin/main` exits 0 with no errors or warnings. A `code-search` false positive was reworded out. The Scope paths are written in full.
- Docs and tests searched.
  - Nothing imports the new modules yet.
  - No test pins the export set of `template.ts`.
  - No doc becomes untrue.
  - The module-map and `ARCHITECTURE.md` rows stay with SGS-256.
- The design's `SearchPanel` Callers row says the prop is `text` and `duration`. The ticket names them `text` and `durationSeconds`.
- Task branches `sgs-253-search-form-model` and `sgs-254-search-worker` do not exist yet. I read the ticket Scopes for their names instead and ran no scratch checkout.

## Overlap

- With SGS-253, on `search/template.ts`. It is covered by `Depends on`.
- No other open ticket overlaps.

## Open questions

None.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-255-search-view.md
risk: standard
questions: 0
