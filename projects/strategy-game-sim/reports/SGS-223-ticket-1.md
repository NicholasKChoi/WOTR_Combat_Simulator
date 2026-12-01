# SGS-223 ticket report (n=1)

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-223-charts-take-runs.md`

## Summary

SGS-223, "Charts take 1-3 runs: run keys, per-position dash, run legend; pinned chart paths removed". Feature, component aoe4-build-order, Milestone M14 (M14.2, M14.3, M14.4), risk standard, about 320 business-logic lines, Depends on none, branch `sgs-223-charts-take-runs`. It replaces the pinned paths in `chart-rows.ts`, `chart-legend.tsx`, `line-chart.tsx`, `results.tsx` and `result-series.ts` with a `runs` list. Run keys are `runKey`. Dashes are `RUN_STROKE_DASH`. Colours follow the key's place in the union order. There is a `RunLegend`. The active run gets the full treatment (owner answer O1). Other runs get unlabelled age-ups, rings, fainter tier text and per-run pop-cap marks. The page passes one run until sets open. A pin still fills the Key results table but is no longer drawn. Criteria are mostly unit tests on pure helpers, plus a typecheck proof that the `pinned*` exports are gone. Docs (`docs/aoe4-build-order-ui.md`, `page-help.tsx`) and the pinned acceptance assertions to delete are listed by rule with example titles.

Diagram: none (single-component change; the one-line sentence is in the ticket).

## Open questions (designer)

1. Does a one-member set show the bare series name? The ticket uses a run-count rule: the suffix applies only with 2 or more runs.
2. Do non-active runs' pop-cap marks carry the bottom label? The ticket draws them unlabelled with a hover title.

## Assumptions and notes

- The legend `data-line-style` values are `solid`, `dashed` and `dotted` for positions 1, 2 and 3.
- Recharts SVG is not rendered in unit tests, so dashes, rings, tooltip lists and layering are covered through exported pure helpers. The SVG itself is first exercised on 2 or 3 runs once D1 and T1-T3 add set acceptance coverage.
- The page-help "Pin and compare" clause is fixed here, although a later ticket (P) rewrites that section.

## Lint

`ticket-lint.py` reports no errors. The warnings that remain are:

- `sibling-overlap` with SGS-221: both only read `design/M14.md`, and neither edits it, so they can run in parallel.
- `review-only` on the docs criterion: the doc and the help text are text no test can run.
- `open-question`: both questions are about secondary rendering. The main path does not depend on them.

## Overlap

No other open ticket shares code files. SGS-221 and SGS-222 are siblings with no shared files. The compare ticket (P) removes the pin control, compare table and pin storage, which this ticket leaves alone.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-223-charts-take-runs.md
risk: standard
questions: 2
