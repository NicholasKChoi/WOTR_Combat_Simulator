# SGS-254 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-254-search-worker.md`

Summary: "Add the build-search worker: message protocol, throttled handler, worker entry". Feature, M17, component aoe4-build-order, standard risk, about 155 lines of business logic, no dependencies, no sibling overlap (it touches no file another M17 ticket changes; the only edit to an existing file is a type-only narrowing of `rejectionTally`'s `kind` in `cli-format.ts`). Criteria cover M17.1 worker side: `issues` only on a bad template, `progress` then `done` with the right `stoppedBy`, the 100 ms throttle (including the boundary), top-10 `best` ordering and ties, rejection counts through the existing `rejectionTally`, snapshot posts, `error` on a throw, and the A3 check that the clock changes only how many progress posts happen.

Decisions made from the design where the plan's Q6 and Q7 differ or are open:
- Q6: the entry passes `Date.now` (the design's contract line wins over the plan's `performance.now`); the handler takes `now` injected.
- Q7: `BEST_ROWS` is defined in `worker-protocol.ts`.
- `rejectionTally` types `kind` as `string`; Scope narrows it in place to `CandidateRejection['kind']`, so no cast is needed. Its existing tests keep their assertions.

Diagrams: none. The ticket uses the one-line "no diagram required" sentence.

Open questions: none.

Notes for the manager:
- The plan said this ticket would record a `next build` run, but nothing references `search.worker.ts` until the page ticket (outline D) adds `new Worker(...)`, so `next build` would not bundle it. The worker entry is covered by `tsc` only. The ticket lists Turbopack bundling of the worker with its roughly 330 KB game-data JSON, and the DOM-lib typing of `self.postMessage`, under Unverified assumptions. Outline D's Playwright spec is what first exercises them.
- Docs (ARCHITECTURE.md row, module map, UI docs) are left to outline D, as the plan assigns. Nothing documented becomes untrue here.
- Lint: `ticket-lint.py --graph --spec` exits clean with no warnings. Mutation and runnable-criterion checks are n/a (new code, no existing check to mutate).
- No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-254-search-worker.md
risk: standard
questions: 0
