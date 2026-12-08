# SGS-237 implementer report 7

Rework 1 pass. Ticket SGS-237 (Chore, standard). Branch `sgs-237-set-member-dropdown`, tip `a34318b78ca56484b0a25d61efbd86fedc6af31d` (unchanged, no code change). Checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-237-set-member-dropdown`.

`checkout.sh task` reused the checkout; the checkout has no `origin/sgs-237-set-member-dropdown` ref, so the own-commit check is skipped. The tip was a34318b before and after.

The three Required fixes ask only for mutation claim rows. All three dictated breaks failed on their own assertion, so the branch is left with no code change. The Mutation checks of `SGS-237-implementer-5.md` carry forward unchanged; the rows below are added to them.

## Files touched

None this pass.

## Tests run

No code changed. The breaks below ran the unit file `set-member-picker.test.ts` (7 tests; each break fails 1, 6 pass) and the acceptance specs alone with `npx playwright test acceptance/aoe4-build-sets.spec.ts -g '<test>'` after `npm run acceptance:setup` in one `run.sh` command.

## Mutation checks

`mutation-items.sh` line: `at a34318b78ca56484b0a25d61efbd86fedc6af31d 3ae002dcc041d179` (same hash at the final tip; no test file changed).

Ran in the `mutate-SGS-237` scratch (`checkout.sh scratch`, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`; codegen not set). `tree-record.sh` of the task checkout before the scratch and after removing it: both `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing; they match. Each break was reset with `git checkout -- .` and `git diff --exit-code` before the next. The scratch was removed.

Carried forward from implementer-5: all rows of its Mutation checks tables (unit and acceptance). Added claim rows:

| claim row | item `file:line` | claim | break | failing line |
|---|---|---|---|---|
| unit | set-member-picker.test.ts:49 | "one option per member" | `set-member-picker.tsx:33` `members.slice(0, 2).map(...)`; options array had 2 entries, not 3 | set-member-picker.test.ts:53 |
| unit | set-member-picker.test.ts:49 | "in position order" | `set-member-picker.tsx:33` `[...members].reverse().map(...)`; first option position 3, not 1 | set-member-picker.test.ts:53 |
| acceptance | aoe4-build-sets.spec.ts:342 | "keeps the run bar within its share" | `workbench.module.css` `.memberSelect` gets `height: 20rem`; `barShare` false, options and title unchanged | aoe4-build-sets.spec.ts:351 |
| acceptance | aoe4-build-sets.spec.ts:329 | "every option the full label" | `set-member-picker.tsx:35` option text `memberLabel(position, name?.slice(0, 50) ?? null)`; `barShare` true, title unchanged, option texts cut to 57 characters | aoe4-build-sets.spec.ts:337 |

Each break failed only on the claim it names (the diff in the failure output shows the other fields equal).

## Codegen, build, lint

No code changed since implementer-5 (build, `tsc`, `lint:dup`, `npm test` all passed there). Not rerun.

## Invariant check

A1, A2, A3 upheld; no code change.

## Doc claims, pinned outputs, pre-existing tests edited, unverified assumptions added, defects fixed

None this pass.

## Out-of-scope findings

Unchanged from implementer-5: `acceptance/aoe4-build-sets-compare.spec.ts:384-390` reads `keys` and `present` in two un-polled `evaluateAll` calls (flake; test does not use the picker).

## Verdict
verdict: needs_review
tip: a34318b78ca56484b0a25d61efbd86fedc6af31d
