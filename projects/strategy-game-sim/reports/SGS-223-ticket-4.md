# SGS-223 ticket report 4 (re-spec 2)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-223-charts-take-runs.md`

## Summary

SGS-223 "Charts take 1-3 runs: run keys, per-position dash, run legend; pinned chart paths removed" (Feature, M14, component aoe4-build-order, ~320 LOC, Depends on none, Risk standard). This re-spec folded in the 2 spec gaps from `reports/SGS-223-spec-gate-3.md`:

1. **Single run at a position other than 1** (untagged). The M14 design's Behavior rules say a member keeps its position for styling even when an earlier member is unavailable, and that an unavailable or failed member gets no lines. So a set whose member 1 failed passes only position 2. I added a Scope "Position rule": data keys, `data-series`, dash and `data-run` always come from `runKey` / `RUN_STROKE_DASH` of the run's own position. Only the line name and the run legend depend on how many runs are drawn. I also searched the ticket for every statement that treated "one run" as bare keys, solid lines, or today's output, and changed each to "one run at position 1": the `chart-rows.ts` rows bullet, the `line-chart.tsx` "DOM is what it is today" sentence, the rows, legendItems and "draw exactly what they draw today" criteria. New cases for a single run at position 2:
   - rows hold `m2:` keys and no bare key
   - legend items are dashed
   - the line listing gives `m2:` data keys, the `6 4` dash and bare line names

   Each of these fails at the base, because no `runKey` exists there.
2. **Pop-cap hover title** [mechanical]. I removed the invented exact string `<label> <m:ss> (<position>. <name>)` from the Scope bullet. It is now a rule: the title names the mark's label, its time as m:ss, and the run's position and name, with the wording left to the implementer. The pop-cap criterion now asserts that each piece is present, not one exact string. The age-up marker title `<age> (<position>. <name>) <m:ss>` stays, because the design fixes that one.

Changed criteria are tagged `(respec 2)`. `## Re-spec 2 - 2026-12-01` is appended. No branch work exists.

Diagrams: none (single component, outside the core control loop; unchanged).

Open questions: none.

Overlap: none new. Searching for other run-count-dependent statements found only the ones listed above. The compare table is out of scope.

## Lint

`ticket-lint.py --graph ... --spec` reports no errors. One error appeared mid-run, on a backticked `design/M14.md` in the new Position rule; I reworded the reference and the error cleared. Three warnings remain, the same ones spec-gate 3 already judged acceptable:
- `sibling-overlap` with SGS-221 and SGS-224: all three tickets name only `design/M14.md` as a reference. They share no code files: SGS-221 and SGS-224 cover the build-set API and client, and SGS-223 covers only the chart components, the page, and the docs and specs. They can run in parallel.
- `review-only` on the docs criterion: it covers doc text, and `page-help.test.ts` also asserts the new Charts text.

Self-check: n/a (risk standard; spec-gate runs it).


## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-223-charts-take-runs.md
risk: standard
questions: 0
