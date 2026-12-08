# SGS-236 review 3

Branch sgs-236-key-results-table-fits-1200-1280, tip 8345d508b98fb2fd0f0a602c9fd3d43a203716b7, base origin/main (d70b9a6). Full-branch review (no delta).

## Blocking findings
None.

## Acceptance criteria
1. 1200 and 1280 px, default page: PASS. The new spec's 1200/1280 default-page rows assert `wrapperOverflow` 0 and `pageOverflow` 0 (spec:65). The implementer record shows them failing at base with wrapperOverflow 6.
2. 1200 and 1280 px, set of three (4 columns): PASS. Same rows with the `th` count 4 (spec:49), failing at base.
3. 1800 px still fits and `compare-scroll` still computes `overflow-x: auto`: PASS. The 1800 rows assert both (spec:48, spec:65) and pass at base and tip. `.scrollBox` is untouched.
4. Cells readable (no `scrollWidth > clientWidth`) at 1200 px: PASS. `clippedCells` is 0 in the same evaluate, and the record has a break for it.
5. No INVARIANTS.md regressions: PASS (see below).

## Invariants and checklist
- A1-A3 (AoE4 simulator): a CSS rule removal and a className change only, so they still hold. No simulation, data, or timing code is touched.
- `scrolledTable` has no remaining references (grep of the checkout). The class was used only in `compare-panel.tsx`.
- LESSONS acceptance rule (layout values read in one `evaluate` inside `expect.poll`): met, spec:52-65.
- REPO.md AoE4 checklist: the CSS-only change adds no `d-*` mix and no copied helper. The three widths are covered by the spec.
- Bug type: the failing-at-base record is present (4 failed, 2 passed at base, on the `toEqual` at spec:65 with wrapperOverflow 6). Chore and Docs checks do not apply.

## Mutation record
- `mutation-items.sh` over origin/main..HEAD printed `at 8345d508b98fb2fd0f0a602c9fd3d43a203716b7 ec61a97331c304ad`. That matches the hash quoted in the implementer report, so the record is not stale.
- Items printed: spec:44 test, spec:47, spec:48 and spec:49 assertions. The record has a row for each, and each row's failing line is the item's own or the assertion at spec:65 that checks the claim.
- The test name's claims each have a row: "fits its wrapper" and "fits the page" (break rows with pageOverflow), "every cell readable" (clippedCells break), and the "on a set of three members" columns claim (spec:49).
- A row reproduces the base behavior (`min-width: 30rem` on the table), and the 1800 row passing alongside it is as expected.

## Lint
`npx tsc --noEmit && npm run lint:dup` in the scratch: 0 errors, 0 clones.

## Bot reconciliation
`reviewBot.cli` is empty, so this section was skipped. `rulesFile` is empty.

## Conventions
- The new spec follows the exemplar's helpers (`gatedTest`, `openPage`, `createSetFixture`, `uniqueClient`, `simulateOk`) and uses a table-driven loop over viewports and cases (no copied test blocks).
- Pre-existing tests edited: none.
- No comments, docs, or doc claims added.

## UI inspection
Did not run. I started the dev server on port 3777 (serve.sh start reported it running) and ran the inspection script through run.sh. The browser got ERR_CONNECTION_REFUSED because each sandboxed command has its own private network, so the server was not reachable from a second command. The server was stopped. I judged the UI from the code and the implementer's recorded runs instead: the CSS change only removes a forced `min-width`, `.scrollBox` still scrolls as a fallback, and the spec run covers overflow and clipped cells at 1200, 1280 and 1800 px. No screenshots were taken.

## Non-blocking notes
- The "default page (one run)" claim has no break of its own, since the column-count break only covers the three-member rows. The columns assertion (spec:49) still checks it. Not blocking.

## Coverage
Reviewed: results.module.css, compare-panel.tsx, acceptance/aoe4-compare-table-fit.spec.ts, the ticket, the implementer report, and INVARIANTS, LESSONS, spec-checklist and REPO.md review checklist entries that touch these paths. Not run: acceptance tests (not permitted for review), UI inspection (see above).

## Verdict
verdict: APPROVE
tip: 8345d508b98fb2fd0f0a602c9fd3d43a203716b7
