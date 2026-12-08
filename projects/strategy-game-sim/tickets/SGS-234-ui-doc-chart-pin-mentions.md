# SGS-234: Remove the pin mentions from the AoE4 UI doc's chart and zoom paragraphs

- **Type**: Docs
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (the chart code Scope reads matches their `Paths:`; the ticket edits a doc only)
- **Unverified assumptions**: none
- **LOC estimate**: 0 (five sentences or clauses in `docs/aoe4-build-order-ui.md`; no code)
- **Depends on**: SGS-227, SGS-232
- **On merge**: none
- **Source**: BACKLOG.md item "AoE4 UI doc still mentions the removed pin"

## Context

The page has no pin: charts draw one line per run of an open set (SGS-223 removed the pinned chart paths) and SGS-227 deletes the pin control, state and storage. `docs/aoe4-build-order-ui.md` still names the pin in its chart and zoom paragraphs, including a claim that the Key results pop-cap row "keeps showing the pinned run's time". SGS-227 edits the same file (its Rework 1 touches the Key results and error paragraphs), so this ticket waits for it; SGS-232 also edits the file (the prebuilt builds bar), so it is a dependency too.

## Scope

All edits are in `docs/aoe4-build-order-ui.md`; the implementer writes the replacements against the code at the base. Each site below is a claim to correct or drop, found by searching the file for `pin` at `origin/main`:

- Population chart paragraph (the one on the population cap mark, `chart-time-mark`): the clause that "the pinned run draws no mark" and that the Key results `pop-cap` row "keeps showing the pinned run's time" describe a pin that does not exist. Read the whole sentence against `components/apps/aoe4-build-order/` chart code and the compare table (`compareTable` in `compare.ts`, as SGS-227 leaves it); correct only what the pin makes untrue and name any other untrue clause in the report.
- Marker paragraph: "a pinned run or a run with no markers leaves it drawn where it was" (the population cap mark is not a marker): drop the pinned run from the list.
- Markers hidden-kinds paragraph: the list "reordering, zooming and pinning" of what hidden kinds survive.
- Chart collapse paragraph: "the hidden series, the chosen view, the zoom window and the pinned run survive a collapse and a move".
- Zoom paragraph: "the view toggle, a new run, and a pin or unpin" in the list of what a chart's window survives.

Not in this ticket: the Key results, pin-control, pin-storage, pinned-label and compare-table paragraphs, the error-state sentence and the "pin name" and "A pin keeps the name it was pinned with" sentences (SGS-227 owns them). When SGS-227 has merged, grep the file for any pin mention it left outside those paragraphs and fix it too, stating the sites in the report.

**Out of scope:** any code, tests, other docs (the search of `README.md`, `ARCHITECTURE.md` and `docs/aoe4-build-order*.md` other than the UI doc found no pin mention), and the chart behavior itself.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] None of the five sites above (population cap mark sentence, marker paragraph, hidden-kinds paragraph, chart collapse paragraph, zoom paragraph) names a pin, a pinned run, pinning or unpinning, and the pop-cap claim says nothing about a pinned run's time (review reads the doc against the chart and compare code).
- [ ] Every claim the edited sentences still make about the population cap mark, hidden kinds, collapse and zoom holds in the code at the base (review checks each against `components/apps/aoe4-build-order/`).
- [ ] After the edit, `docs/aoe4-build-order-ui.md` contains no sentence describing a pin control, pinned run, pin storage or `pinned-label` anywhere (end state once SGS-227 is merged; review greps the file for `pin`).
- [ ] No INVARIANTS.md regressions

## Open questions

none
