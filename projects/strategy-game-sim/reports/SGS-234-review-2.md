# SGS-234 review 2

Ticket type Docs, risk low. Tip reviewed: 9f1781e89855c6a7c3b0df869a42593d1c7d4ed0. Base origin/main.

## Setup note

checkout.sh scratch/remove returned "bad project slug" because PROJECT_DIR was not exported in my shell. I reviewed in the task checkout read-only (`.../worktrees/sgs-234-ui-doc-chart-pin-mentions`, HEAD equals the tip). No scratch was created, so there is nothing to remove (deferred cleanup: none).

## Blocking findings

None.

## Acceptance criteria

- Criterion 1 (five sites name no pin, pop-cap claim says nothing of a pinned run): pass. The diff changes only `docs/aoe4-build-order-ui.md` (6 insertions, 6 deletions). It removes "the pinned run draws no mark, and the Key results `pop-cap` row keeps showing the pinned run's time" and "a pinned run" (marker paragraph). It also removes "pinning" (hidden kinds), "the pinned run" (collapse) and "a pin or unpin" (zoom).
- Criterion 2 (remaining claims hold in code): pass.
  - "The page draws one run, so one mark": `results.tsx:125-143` maps `runs` and builds `timeMark` per run from `chart.timeMark?.(run.result)`, and the doc already says the page draws the shown result as the one run.
  - The cap mark is independent of marker kinds: `populationCapMark` is the `timeMark` source (`results.tsx:74,84`), not part of the markers list, so the "hiding every kind, hovering or focusing, and a run with no markers all leave it drawn" claim holds.
  - The rewritten marker sentence keeps its three conditions.
  - The hidden-kinds, collapse and zoom lists are unchanged apart from the removed pin term.
  - The `pop-cap` row reads per-run results in `compare.ts`/`compare.test.ts` with no pinned run.
- Criterion 3 (no sentence describes a pin control, pinned run, pin storage or `pinned-label`): pass. `grep -i pin` on the file at the tip leaves only unrelated words (spinning-type matches such as "typing", "mapping") and lines 216-217, "The page has no pin ... `aoe4-build-order.pinned-run` is never read, run, shown or cleared". That sentence states the absence and describes none of those things, so it is acceptable. It belongs to SGS-227's paragraph.
- Criterion 4 (no INVARIANTS regressions): pass. Docs only, no code changed, so A1, A2 and A3 are untouched.

## Invariants touched

A1, A2 and A3 (named by the ticket): hold, since no code changed.

## Bot reconciliation

Docs-only diff, not applicable. No bot findings.

## Non-blocking notes

- Code comments in `chart-markers.ts:54-72` use "pinned" for label placement. This is unrelated to the removed run pin and is not doc text.

## Coverage

Reviewed the full diff, the ticket, the implementer's docs report, `results.tsx` chart wiring, and a code-wide search for pin terms. I ran no lint (docs-only change) and no UI inspection (no UI change).

## Verdict

verdict: APPROVE
tip: 9f1781e89855c6a7c3b0df869a42593d1c7d4ed0
