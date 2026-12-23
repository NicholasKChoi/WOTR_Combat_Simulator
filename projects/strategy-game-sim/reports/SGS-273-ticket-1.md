# SGS-273 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-273-set-listing-api.md`

Summary: "List build sets: `BuildStore.listSetIds`, `listBuildSets` and GET on the build-sets collection". Component aoe4-build-order, Feature, M20, Risk high, about 300 lines of business logic, Depends on none, On merge none. It covers `listSetIds` on the memory, file and Blob stores (newest write first, per Q2), the new `build-set-list.ts` (query schema, summaries, filters, offset paging, 500 scan cap, per-store 60 s cache, `clearBuildSetListCache`), `takeListSlot` and `LIST_RATE_LIMIT`, the GET branch of `createBuildSetReply`, the OpenAPI `listBuildSets` operation at version 2.14.0, the format doc, and the Blob fake gaining `list`. Plan answers Q2 to Q6 and Q8 are folded in.

Risk: high. Strong-model triggers: it adds a method to the `BuildStore` interface that all three stores implement, and it changes the collection route's existing 405 and its OpenAPI contract. No `criticalPaths` file is touched.

Diagram: one Mermaid flowchart of the list request path (the route, the list limit, the cache, the store reads, and the cache clear on create and PUT).

Open questions: none.

Overlap with other tickets: none. Dependencies: none.

Lint: `ticket-lint.py --graph --spec` gives no errors. One warning stands: `review-only` on the docs criterion. That criterion is on doc text no test can run, so it keeps the review-checked form.

Things worth knowing:
- `code-repo.sh` and `checkout.sh` were not needed. I used `code-repo.py`, because the `.sh` is gone.
- `installBlobFake` has five call sites, and `BlobMocks` gains `list`. Scope lists them as examples, so the implementer must update every one.
- The design clears the cache on create and PUT only, not DELETE. I kept that and put it under Out of scope: a deleted set can show for up to 60 s and then 404 when opened.
- Memory-store order is key creation order reversed. A PUT does not move a key, but file mtime and Blob `uploadedAt` do change on overwrite. The ticket says "newest write first", and the memory-store tests should pin the order the implementation returns.
- Blob `list` ordering and `uploadedAt` on overwrite are listed under Unverified assumptions. The factory cannot run the live Blob test.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-273-set-listing-api.md
risk: high
questions: 0
