# SGS-273 ticket re-spec (Re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-273-set-listing-api.md`. Read at `origin/main` (Depends on none).

## Summary

SGS-273, "List build sets: `BuildStore.listSetIds`, `listBuildSets` and GET on the build-sets collection" (component aoe4-build-order, M20, Feature, risk high). It is about 310 business-logic lines, up from 300 because of the stale-fill guard, and has no dependencies. I folded in both spec gaps from `reports/SGS-273-spec-gate-2.md` and two of its non-blocking notes:

- **Cache race (gap 2).** The `build-set-list.ts` cache bullet gains a rule: a fill that began before a clear of that store does not populate the cache. The in-flight request still answers with what it read. The rule holds when the store has no cache entry at the time of the clear (the cold-cache case), so the clear must record something per store that outlives an absent entry, for example a per-store generation. A new `(respec 1)` criterion names a gated-store test: hold a list inside `listSetIds` or `getSet`, run a create through `createBuildSetReply` (and a PUT through `buildSetReply`) to completion, then release the gate. The next list must show the change and read the store again. The test fails on a plain fill-after-read and on a clear that only deletes an existing entry.
- **Docs sites (gap 1, mechanical, plus a pattern search).** The Docs bullet now names three more statements in `docs/aoe4-build-order-format.md` that become untrue:
  - the Named builds routes bullet "... Reads and deletes cost nothing";
  - the Storage intro's `<env>/rate-limit/<client>.json` "for save counters";
  - the "Save limit" paragraph, which says `save-rate-limit.ts` owns only the save limit and its counter.

  Searching the whole pattern in code comments found more sites, now listed in the `save-rate-limit.ts` bullet:
  - the `save-rate-limit.ts` header comment;
  - in `build-store.ts`: the file header, the `CounterUpdate` doc comment ("the saves counted so far") and the `BuildStore` doc comment ("save-rate counters");
  - the `rateCounterKey` doc comment in `saved-builds.ts`.

  `docs/aoe4-build-order-search.md` ("per-client save limit" for named-build saves) is still true and is left alone.
- **Note: the cache is per instance.** The Docs bullet now says the cache is kept per server instance. A create or PUT clears only the cache of the instance that served it, so another instance can show the change up to 60 s late.
- **Note: Windows file name.** The design fixes the counter key `list:<clientKey>`, so I kept it. Scope has the implementer write a code comment where the list counter key is built: the file store's counter file then holds a colon, which Windows file names reject (Linux, macOS and WSL accept it).

The docs criterion is tagged `(respec 1)` and now covers the new sites and the per-instance statement. The diagram's clear edge now notes the stale-fill rule. I appended `## Re-spec 1 - 2026-12-22`.

**Not folded:** the note on bounded concurrency for a cold fill. The manager asked only for the two cheap notes, and a concurrency bound on a `high` ticket would need its own tested criterion. It is still open for the manager to route.

## Diagrams

The existing component flowchart is kept; only the label on the clear edge changed.

## Open questions

none

## Overlap

`ticket-lint.py --graph` printed no errors and these warnings:

- **`sibling-overlap`:** SGS-275, 276, 277 and 279 also name `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md`. The warnings stay. These are doc-index edits whose conflicts are mechanical, and spec-gate round 2 already accepted that the tickets run in parallel. No sibling names `docs/aoe4-build-order-format.md`.
- **`review-only`:** this is on the docs and comments criterion, which covers text no test can run, so it keeps its review-checked form.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-273-set-listing-api.md
risk: high
questions: 0
