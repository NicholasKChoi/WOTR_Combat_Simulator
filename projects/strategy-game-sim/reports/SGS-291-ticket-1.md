# SGS-291 ticket report

File: `tickets/SGS-291-worker-reference-curves-least-behind.md`

Summary: "Worker passes the reference text in and posts reference curves, row curves and least-behind rows". It is a Feature in aoe4-build-order, milestone M22, risk standard, about 120 lines of logic. It depends on SGS-288 and SGS-289. It covers M22.5 for the worker side.

- `worker-protocol.ts` gains `SearchProgress.reference`, `.leastBehind` and `curves` on each best row.
- `search-worker-handler.ts` passes `referenceText` to `parseSearchTemplate`. It takes the reference curves from `onReference` and puts them on every post. It keeps the row curves from `onCandidate(candidate, curves)`. It also fills a `leastBehind` list with behind-only candidates, ordered by `compareBehind` and capped at `BEST_ROWS`.
- `EMPTY_PROGRESS` in `search-run.ts` gets the new fields.

Criteria cover:
- no-reference behavior unchanged, with null and empty fields;
- the missing-`referenceText` issue;
- row curves belonging to their own candidate;
- least-behind contents, order, tie order and cap;
- exclusion of accepted and age/stall candidates;
- snapshot immutability;
- `EMPTY_PROGRESS`.

Type: the launch said Feature or Chore, and I wrote Feature. The ticket adds fields the page receives, and the outline has no owner-invisible scope.

Diagrams: one flowchart, because the change crosses the page, worker and optimizer.

Overlap: SGS-289 also edits `worker-protocol.ts` (request field only) and `search-run.ts`. This ticket depends on SGS-289, so there is no conflict. No sibling-overlap warning is standing. The lint ran clean (exit 0).

Self-check of spec-gate items: I did not run it (standard risk).

Docs: `docs/aoe4-build-order-ui.md` and `docs/aoe4-build-order-search.md` stay true until the view ticket lands. The docs ticket owns them, and the ticket says so.

Fixtures: `search-panel.test.ts`, `search-run.test.ts`, `search-table-model.test.ts` and `search-test-helpers.ts` carry `SearchProgress` or best-row literals, so the ticket lists them as examples.

Open questions: none.

Note: the sandbox failed to initialize partway through, so my commands ran unsandboxed after that.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-291-worker-reference-curves-least-behind.md
risk: standard
questions: 0
