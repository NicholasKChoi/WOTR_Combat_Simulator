# SGS-227 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-227-compare-runs-pin-removal.md`

## Summary

SGS-227, "Key results table for 1-3 runs; remove the pin control, pin state and pin storage". Feature, component aoe4-build-order, M14 (criteria M14.2, M14.3, M14.4), risk standard, about 230 business-logic lines. It replaces `compareRows` with `compareTable` and a `CompareRun` builder, and rewrites `ComparePanel` as one column per run with `(editing)`, best marking (ties included) and the `…`, `unavailable` and `could not run` cell texts. It deletes the pin everywhere: the `ComparePanel` props and buttons, the page state and restore effect, `pin-storage.ts` and its test, and `.pinnedLabel`. The old `aoe4-build-order.pinned-run` key is never read or cleared, and a new acceptance case proves that. It also covers the help section, the UI doc statements made untrue, the pin steps in existing specs, and the deletion of `aoe4-build-order-pin-compare.spec.ts`. Depends on SGS-225, SGS-226, SGS-228 and SGS-229.

## Diagrams

One Mermaid flowchart of the compare data flow: `useAutoRun`, `useSetRuns` and the set open flow feed the pure builder, which feeds `compareTable`, which feeds `ComparePanel`.

## Open questions

None (0).

## Overlaps and dependencies

- Depends-on is SGS-225, SGS-226, SGS-228 and SGS-229. SGS-226 edits the page, and SGS-228 and SGS-229 leave pin steps in specs that this ticket also touches.
- SGS-230 already depends on SGS-227, so SGS-230 is not listed here, to avoid a cycle. I assigned the pin steps in `aoe4-help-modal`, `aoe4-chart-views`, `aoe4-chart-layout` and `aoe4-gathered-resources` to this ticket as removal. SGS-230 writes the set-fixture cases.
- Deviation from the plan: the table cases go into `aoe4-build-sets-compare.spec.ts` as separate describes, after SGS-225. SGS-230 adds its own describes to the same file and already depends on this ticket.
- Deviation from the plan: the table is not dimmed on invalid input. The UI doc says only the charts and the step table's run cells dim, so the table keeps the last numbers. The plan outline said "dimmed on invalid input".
- The design's `CompareRun` gains a `durationSeconds` field, because `run ends at <m:ss>` needs that run's own duration. This is listed in On merge for CONTEXT.md Key surfaces.
- Lint: `sibling-overlap` is clean. One `review-only` warning stands on the docs criterion, which is a doc the template allows to keep the review-checked form.

## Self-check

Agent `ticket`; standard risk, so spec-gate runs items 1 to 17. I ran the searches for tests, docs and comments, listed in Scope. No `ok`/`n/a` list is needed for a non-low ticket.
- Code not read from the main checkout; all code read at `origin/main`.
- No scratch checkout was made.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-227-compare-runs-pin-removal.md
risk: standard
questions: 0
