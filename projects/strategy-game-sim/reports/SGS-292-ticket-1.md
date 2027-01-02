# SGS-292 ticket report

File: `projects/strategy-game-sim/tickets/SGS-292-search-view-reference-controls-behind-gain-curves.md`

Summary: Feature, component aoe4-build-order, milestone M22 (outline G), risk standard, about 300 lines of business logic. It depends on SGS-291 (which brings in SGS-289 and SGS-288). It adds the reference, grid, tolerance and protect controls, the Behind and Gain columns, the least-behind table and note, and the `SearchCurves` charts (military and villagers against the reference). It also adds `curveChartData` and `selectedRow`, and a new Playwright spec, `acceptance/aoe4-search-reference.spec.ts`. The criteria cover the unit level (controls by source, `aria-invalid`, the table model, `curveChartData`, selection), the acceptance cases (current, saved build, pasted text, least-behind, none, keyboard, layout at 1200, 1280 and 1800 px) and the typecheck.

Decisions the ticket states:
- `search-curves.tsx` uses recharts directly. `SeriesChart` in `line-chart.tsx` renders a `<tbody>` of the results table and cannot sit in the panel. The ticket says to reuse the `chart-rows.ts` helpers.
- The default source is now `current`, so existing Search acceptance specs that expect accepted rows pin source `none` in their setup.

Diagrams: one Mermaid flowchart (crosses page model, view and chart). No state diagram.

Lint: `ticket-lint.py --graph --spec` exits 0. Its two `sibling-overlap` warnings with SGS-290 (`cli-format.ts`, the search doc) are gone. I reworded Scope so it no longer names those files, because this ticket only reads the behind-text helper and leaves the docs to the docs ticket.

Open questions: none.

Overlap with other tickets: none that needs action. SGS-289 edits `search-panel.tsx` and `template-form.ts`, but it is an ancestor through SGS-291.

## Out-of-scope findings

- `components/apps/aoe4-build-order/search-table-model.ts` `rowOf`: shows a missing score as `0` (`breakdown.score ?? 0`). This is harmless for accepted rows, and the ticket changes it to `—` for least-behind rows.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-292-search-view-reference-controls-behind-gain-curves.md
risk: standard
questions: 0
