# SGS-227 implementer report 5 (rework 1)

- Ticket: SGS-227. Branch: `sgs-227-compare-runs-pin-removal`. Tip: `bf0a44f44b9f814a70983f02b7ce70c9fe31c45c` (one commit on top of b7678d6).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-227-compare-runs-pin-removal`
- Own-commit check: skipped (the checkout has no `origin/sgs-227-compare-runs-pin-removal` ref); the `checkout.sh task` call reused the checkout at the same tip.

## Files touched

- `docs/aoe4-build-order-ui.md:217` - reload sentence replaced with the exact text from the checklist.
- `docs/aoe4-build-order-ui.md:248` - "no compare table" sentence replaced with the exact text from the checklist.
- `components/apps/aoe4-build-order/page-help.tsx` (help-compare paragraph) - text replaced with the exact text from the checklist.

All four Required-fixes boxes are done (three text fixes, one mutation record).

## Tests

- `npx vitest run components/apps/aoe4-build-order/page-help.test.ts`: 7 passed. Its regexes (`table lists the builds of a set side by side`, `marks the best value`, no pin) still match the new paragraph.
- `npx tsc --noEmit && npm run lint:dup`: no errors and no clones reported. The tail of the `lint:dup` output was only banner text, so no clone count was shown.
- No code logic changed. I did not re-run the full unit suite or `next build`; the diff is two doc sentences and one JSX text paragraph.

## Doc claims

- `docs/aoe4-build-order-ui.md:217` "A reload runs only the build or set the address names with `?s=`, `?n=` or `?b=` (the first build when it names none), and restores no run from storage." Exact text from the checklist.
- `docs/aoe4-build-order-ui.md:248` "...which shows no compare table until a run has a result (with a set open, another member's result is enough)." Exact text from the checklist. Code: `compareRunList` in `set-open.ts` makes a non-active member `ok` from `useSetRuns` independent of the active member's shown result, and the panel renders the table once any run has a value.
- `page-help.tsx` help-compare: "The key results table lists the builds of a set side by side, one column each, and marks the best value in each row where two or more builds have one. Without a set it lists the one build you are editing." Code: `compareTable` `best` is empty unless two or more runs have a value; with no set `compareRunList` returns the one run.

## Mutation checks

`mutation-items.sh` line quoted: `at bf0a44f44b9f814a70983f02b7ce70c9fe31c45c df4ab904a9962225`. The hash is the same as in implementer-3 and review-4 (no test file changed since), so the earlier table stands. Only the rows below are new or re-pointed.

The checks ran in the `mutate-SGS-227` scratch (created with `checkout.sh scratch`, removed after). Provisioning: `link-node-modules.sh .` and `npm run acceptance:setup` through `run.sh`. Each run was `timeout 400 npx playwright test acceptance/aoe4-build-sets-compare.spec.ts -g 'moves .editing.' --reporter=line`. `tree-record.sh` on the task checkout before and after: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (the status listing was empty both times). The scratch was reset with `git checkout --` and `git diff --exit-code` after each break.

| Item | Break | Failing line |
|------|-------|--------------|
| `sets-compare.spec.ts:184` claim "(editing) moves with a member switch" | (a) `pages/apps/aoe4-build-order.tsx:642` `activePosition={openSet === null ? null : 1}`. The picker still moves, so `:188` passes. | `:151` (headers poll), reached from the `:189` call. Header 1 keeps `(editing)`: received `1. Compare long (editing)` / `2. Compare short`, expected `1. Compare long` / `2. Compare short (editing)`. |
| `sets-compare.spec.ts:184` claim "keeps each column its own member run" | (b) `pages/apps/aoe4-build-order.tsx:213` `compareRunList(setMembers, 1, ...)`. | `:151` from the `:189` call, not `:163`. After the switch both runs are `running`, so no run has a value, every row is dropped, and `compare-key-numbers` is absent. This differs from review's prediction of `:163`, so I added the next row. |
| same claim (columns keep their own numbers, headers still right) | (b2) `components/apps/aoe4-build-order/set-open.ts:~131`, before `const run = setRuns[position]`, insert `if (position === 1) return pendingCompareRun(position, name, 'running')`. Before the switch it behaves the same; after it, column 1 reads `…`. | `:163` (cells poll), reached from the `:189` call. Column 1 received `…` where `270` was expected. |
| `sets-compare.spec.ts:192` claim "reads … while held" | P6 variant (running text blank) | `:197` (re-pointed from `:196`) |

## Codegen, build, lint

- codegen: none set. build: not re-run (doc and text changes only; the previous tip built). lint: `npx tsc --noEmit && npm run lint:dup` clean on the final tip.

## Invariant check

A1, A2 and A3 upheld: no game number or simulation output changed.

## Unverified assumptions

None added.

## Out-of-scope findings

None new. The implementer-3 note about chart paragraphs naming a pin (SGS-223's) stands.

## Verdict
verdict: needs_review
tip: bf0a44f44b9f814a70983f02b7ce70c9fe31c45c
