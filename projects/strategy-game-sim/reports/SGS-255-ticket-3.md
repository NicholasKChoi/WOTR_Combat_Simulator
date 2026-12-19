# SGS-255 ticket re-spec (report 3)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-255-search-view.md`

## Summary

This is Re-spec 1 of "Add the Search view's run controller, best-so-far table model and panel". The component is aoe4-build-order and the LOC estimate is still 215. It depends on SGS-253 and SGS-254. It folds in the three gaps from `reports/SGS-255-spec-gate-2.md`:

- **Gap 1.** `start` now bumps `runId` and terminates any previous worker in every state, before either path, including the `#search`-line `issues` path. A stale `progress`, `done` or `onerror` from the old worker therefore cannot overwrite `issues`. The design's Run row already says "bumps `runId`, terminates any previous worker", so this follows the design. The state diagram now has every `start` edge to `issues` and to `failed` from each state. A new `(respec 1)` criterion covers it: `start` with a `#search` line during a run gives `issues`, and later messages or `onerror` from the old worker leave it `issues`.
- **Gap 2.**
  - When `createWorker` throws, the state is `failed` with `progress` null and `template` null, even after an earlier run.
  - When `onerror` fires on the current worker, the state keeps the last progress and the run's `template` object, and the worker is terminated. An `onerror` from a worker that is no longer current is ignored.
  - The `error` message now also keeps the `template` object.
  - Criteria 3 and 6 are revised, and each case has a test.
- **Gap 3 (mechanical).** Criterion 2 now says the trimmed form name and names a padded name (`"  A  "`) as the test case. A search of SGS-255 and SGS-256 for "form's name" and the old `failed` wording found no other site.

The criteria cover the controller lifecycle (start, messages, stale `runId`, stop and dispose, could-not-start, `#search` lines, `start` to `issues` during a run), the table model, the panel's static render, the hole helpers, and the build and lint gates.

- Diagrams: the state diagram of the controller, updated.
- Open questions: none.
- Overlap: none. SGS-256 does not depend on the `failed` state's fields.
- `ticket-lint.py --graph ... --spec` exited 0 with no errors or warnings.
- Self-check skipped: the ticket is `standard` risk, so spec-gate runs it.
- No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-255-search-view.md
risk: standard
questions: 0
