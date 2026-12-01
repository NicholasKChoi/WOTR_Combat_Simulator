# SGS-223 spec-gate report 5

Ticket: `tickets/SGS-223-charts-take-runs.md` (risk standard, base `main`, no dependencies). Read at `origin/main` after `git fetch`.

## Lint

`ticket-lint.py` reports no errors and three warnings, the same three as report 3.

- Two `sibling-overlap` warnings, with SGS-221 and SGS-224. Both tickets only share the name `design/M14.md` in Scope. SGS-223 edits `components/apps/aoe4-build-order/*`, `pages/apps/aoe4-build-order.tsx`, `docs/aoe4-build-order-ui.md` and acceptance specs. The other two touch the build-set API and the browser set client. No file overlaps, so they can run in parallel.
- One `review-only` warning, on the docs criterion. The criterion is on doc text, which a reviewer may confirm. The page-help Charts text is also pinned by a `page-help.test.ts` assertion.

## Re-spec 2 gaps from report 3

- A single run at a position other than 1 is now defined. The Scope position rule fixes its keys, dash, `data-series` and `data-run` from its own position. Criteria 2, 4, 5 and 14 have single-run-at-position-2 cases. This matches `design/M14.md` line 175, where a member keeps its position.
- The non-active pop-cap hover title is now a rule: it names the label, the time as m:ss, and the run's position and name. The criterion asserts each piece, not one string. The design (line 204) says only "unlabelled with a hover title", so no invented exact string remains.

## Checks re-run

- Acceptance specs: every spec at `origin/main` that holds `chart-pinned` or `pinned:` is in the deletion rule. These are m3-flow, pin-compare, chart-layout, chart-views, chart-zoom, gathered-resources, help-modal, marker-labels, population-cap-mark and units-chart-upgrade-dots, plus `helpers.ts` (the `loadPinned` helper). The `pinned` hits in `compare.ts` and `compare-panel.*` are the compare table's own props, which the ticket keeps. `docs/aoe4-build-order.md` uses "pinned" for the data snapshot, which is unrelated.
- Page help: the three Charts sentences and the Pin and compare sentence the ticket quotes match `page-help.tsx` lines 97, 102, 107 and 121.
- Unit tests that pin the old shape are covered by the rule for existing tests. The implementer lists the tests edited.
- Open questions: none. Risk `standard` fits a UI-only change with no `criticalPaths` symbol. `On merge: none` is valid. Diagrams are not triggered. Unverified assumptions list the recharts behaviours the unit layer cannot render.
- Items 14 and 17: no open ticket rewrites the same chart code. The Age-up toggle exception repeats today's pinned rule, and its doc paragraph is in the docs list.
- Size: ~320 LOC, under the cap.

## Notes

- With `activePosition` 2 or 3, the run at position 1 is non-active and draws unlabelled. A unit test of the draw-order and age-up functions with a non-1 active run would exercise it.

## Verdict
verdict: READY
