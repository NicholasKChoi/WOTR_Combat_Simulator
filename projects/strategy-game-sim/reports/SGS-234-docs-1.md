# SGS-234 docs report 1

- Ticket: SGS-234, branch `sgs-234-ui-doc-chart-pin-mentions`, base origin/main (d65a29b)
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-234-ui-doc-chart-pin-mentions
- Tip: see Verdict

## Docs touched

- `docs/aoe4-build-order-ui.md`: five pin mentions removed (population chart, marker, hidden-kinds, collapse, zoom paragraphs).

## Doc claims (changed sentences)

- "The page draws one run, so one mark. The mark is not a marker kind ..." - `results.tsx` builds `timeMark` per run from the shown result (`chart.timeMark?.(run.result)`); the doc's earlier sentence already states the page draws one run at position 1.
- "hiding every kind in the control, hovering or focusing an entry, and a run with no markers all leave it drawn where it was" - the mark comes from `populationCapMark` / `result-series.ts` (`populationCapReachedAt`), independent of marker kinds.
- "They survive a new run, a view toggle, collapsing, reordering and zooming" - unchanged claim minus pinning.
- "The hidden series, the chosen view and the zoom window survive a collapse and a move" - unchanged claim minus the pinned run.
- "A chart's window survives collapsing and expanding, reordering, the view toggle and a new run" - unchanged claim minus pin/unpin.

## Removed claims

- "the pinned run draws no mark, and the Key results `pop-cap` row keeps showing the pinned run's time": no pin exists (`compare.ts` `compareTable` has no pinned run; `pop-cap` row reads the shown result).
- "a pinned run" (marker paragraph), "pinning" (hidden kinds), "the pinned run" (collapse), "a pin or unpin" (zoom): no pin state exists in the code.

## Other pin mentions after SGS-227 (grep `pin`)

Only lines 216-217 (persistence paragraph): "The page has no pin ... `aoe4-build-order.pinned-run` is never read, run, shown or cleared." It states the absence, describes no pin control, pinned run, pin storage or `pinned-label`, and belongs to SGS-227's paragraph; left as is. No other leftover pin mentions. No other untrue clause found in the population cap sentence.

## CONTEXT.md Design docs rows

None.

## Lint / codegen / links

Docs-only change; `commands.lint` (tsc, jscpd) does not check docs and was not run. No codegen (`commands.codegen` empty). No links added.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 9f1781e89855c6a7c3b0df869a42593d1c7d4ed0
