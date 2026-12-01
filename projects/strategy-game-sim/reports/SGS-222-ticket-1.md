# SGS-222 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-222-use-set-runs.md

Summary: "Add useSetRuns, the runs of the non-active set members". Feature, M14 criterion M14.2, component aoe4-build-order, risk standard, about 120 business-logic lines, Depends on none. New `components/apps/aoe4-build-order/use-set-runs.ts` and its test: an exported pure controller (cache, per-position statuses, aborts; same shape as `createAutoRunController`) with a thin `useSetRuns` wrapper that creates the controller in an effect. Reuses the `auto-run.ts` request-building and outcome helpers, so any missing helper gets exported there. No page wiring. Criteria cover: statuses and the no-request cases, 400 cached versus other failures uncached, cache keyed by text plus duration (sharing across positions), abort only of requests no member still needs with late replies dropped, dispose, positions kept, and no request during render.

Decisions the outline left open, which I settled in Scope (please check):
- A non-400 error or network failure is `failed` but not cached, so a later member list retries it. The outline only names the 400 and no-convert cases.
- A duration that is not a whole number in bounds is `failed` with no request.
- A member list change aborts only requests no member still needs. The outline says "aborted when the member list changes"; aborting everything would defeat switching members and the cache.
- `position` is a local `1 | 2 | 3` union, because `RunPosition` is added later by the chart and compare tickets. They can swap to it when it exists.
- Two members with the same text and duration share one request.

Diagram: a state diagram of the per-member statuses.

Overlap: none. SGS-221 and SGS-223 share no files with this ticket. It may export helpers from `auto-run.ts`, which no sibling edits.

Invariants named: A1, A2, A3 (their Paths match the new files). Docs searched (ARCHITECTURE.md, README.md, `docs/`, `lib/aoe4-build-order/README.md`): none mention the auto-run files, so nothing becomes untrue. The open-set ticket owns the ARCHITECTURE rows.

Open questions: none.

Lint: `ticket-lint.py --graph --spec` printed no errors or warnings. No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-222-use-set-runs.md
risk: standard
questions: 0
