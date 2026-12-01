# SGS-221 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-221-build-set-api.md`

Summary: "Add the build set record, store methods and build-sets API (OpenAPI 2.8.0)". Feature, M14, component aoe4-build-order, Risk high, about 300 business-logic lines, Depends on none, branch `sgs-221-build-set-api`. Covers M14.1 and M14.4 (record and zod schemas, 4 `BuildStore` set methods on memory/file/Blob, POST/GET/PUT/DELETE routes, extraction of the named-build write path into generic code in `builds-routes.ts` per Q1, OpenAPI 2.8.0 with 2 paths and 4 schemas, the four version pins, `AOE4_SCHEMA_NAMES`, the new contract spec, docs). Read at origin/main; no scratch checkout was made.

Diagram: one flowchart of the PUT check order and compare-and-swap.

Open questions: none.

Decisions the manager should know:
- 413 order deviates from Q2. Q2 says to use the order of `checkSaveBuildRequest` (400 before 413). A schema-valid set record (name at most 100 characters, 3 ids) is far below `BUILD_SET_MAX_BYTES` (4,096), so with that order the design's "JSON over 4,096 bytes is 413" could never fire. The ticket orders it: not an object 400, then size on the received body's JSON text 413, then schema 400. A criterion makes a test fail if the schema check runs first. Say so if the owner wants Q2 as written (the 413 would then be dead).
- Q3: at the base every hand-written `BuildStore` double spreads a real store (`countingStore`, `withBroken`, `racedStore`), so none needs stubs. The ticket keeps the rule for any full literal a sibling adds first.
- Malformed-id 404 comes first in PUT, as in named PUT; the design's order list starts at 401.
- `On merge` carries the CONTEXT.md Key surfaces update for the plan's factory-bookkeeping note.

Overlap: lint warns `sibling-overlap` with SGS-222 on `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md`. SGS-222 only says it does not touch them (its Docs line names those files); it edits `use-set-runs.ts` and `auto-run.ts`. No dependency needed. No overlap with SGS-223 (not written yet at the time).

Lint: `ticket-lint.py --graph --spec` has no errors. Remaining warnings are the two sibling-overlap ones above and one `review-only` on the docs criterion, which is text no test can run.

Self-check: the ticket is `high`, so spec-gate runs; the self-check list is skipped.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-221-build-set-api.md
risk: high
questions: 0
