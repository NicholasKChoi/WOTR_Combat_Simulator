# SGS-226 implementer report 9 (Rework 1)

- Ticket: SGS-226, branch `sgs-226-build-set-form`, tip `f403e9f883b31f32486224851ee3ce0daa2c85c2` (on top of e9c6a09), checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-226-build-set-form`.
- `checkout.sh task` reused the checkout at e9c6a09; the checkout had no `origin/sgs-226-build-set-form` ref, so the own-commit check was skipped.

## Files touched
- `acceptance/aoe4-build-sets.spec.ts`: the seven spec fixes plus the helper refactor and the two cleanups from the Required-fixes checklist.
- `docs/aoe4-build-order-ui.md`: the two sentence replacements, verbatim.

## Required fixes, all ticked in substance
- no-build test: `setSave` disabled asserted after each `set-form-empty` check.
- disabled-in-flight test: both sets seeded in My sets, opened `?s=<other>`, `edit-set` enabled; held GET of the set, chose `set:<id>` directly; `new-set` and `edit-set` disabled, then both enabled after release.
- 412 test: picker `Bravo, Alpha` order asserted.
- create test: picker labels asserted, then `freshPage` + `openBuildSetLink`, `Rush vs boom (shared)` and the same picker labels.
- rename test: after the second rename a fresh page reads `Renamed twice (shared)`.
- Edit set shown: `new-set` visible after the template step; trailing `selectOption` kept and followed by `edit-set` visible.
- `openWithMyBuilds(page, request, client)` added beside `openMineSet`; it replaces the three-line setup in 8 tests.
- Tab-order test uses `await openMineSet(...)`; the unused `const sent` in the held-save test is deleted.
- Docs: both replacement sentences applied verbatim.

## Tests run
- `npm test`: 107 files passed, 1 skipped; 3498 tests passed, 9 skipped.
- Acceptance spec file `acceptance/aoe4-build-sets.spec.ts`: `bash run.sh <checkout> "bash bin/link-node-modules.sh . && npm run acceptance:setup && npm run acceptance -- acceptance/aoe4-build-sets.spec.ts"`: 55 passed.
- No unit tests added or changed; no pre-existing test edited. No pinned outputs.
- tsc and `lint:dup` clean (0 clones). `next build` succeeded. Codegen is not set.

## Doc claims
- `docs/aoe4-build-order-ui.md` "never a template, a `?b=` link entry or a set": the member-options rule (named builds only), given as exact text by the review.
- `docs/aoe4-build-order-ui.md` "on Cancel or Escape, which do nothing while a set save is in flight": `pages/apps/aoe4-build-order.tsx` `closeSetForm` returns early when `setSaving`.

## Mutation checks
`mutation-items.sh` at the final tip printed `at f403e9f883b31f32486224851ee3ce0daa2c85c2 3d56f8163f08a3ce`. The first run, before the commit, printed `at e9c6a09c9782c75111e37377618d32343d0e00ee 3d56f8163f08a3ce`: same hash, so no test file changed in between.
The spec file is new against `origin/main`, so the item list covers the whole file. This rework changed or added only the items below; the rest of the file's items are unchanged since the passed earlier review and were not re-broken.
All breaks ran in the `mutate-226` scratch. Its provisioning: `link-node-modules.sh .` and `npm run acceptance:setup`. `tree-record.sh` on the task checkout before and after: both ` M acceptance/aoe4-build-sets.spec.ts`, ` M docs/aoe4-build-order-ui.md`, hash `06deaef33bd323845e64d827453f220035e9a913`, identical. The scratch was removed.

| Item (file:line) | Break | Failing assertion |
|---|---|---|
| spec:641-642 (templates only: Save disabled) | `set-form.tsx:33` drop `(picks[0] ?? NO_PICK) !== NO_PICK &&` | spec:642 |
| spec:648-649 (`?b=` link only: Save disabled; claim: link entry does not enable Save) | `set-form.tsx:68` `enabled` also true when `options.length === 0` and the URL has `b=` | spec:649 |
| spec:983 (`new-set` disabled during load) | `build-input.tsx` new-set `disabled={false}` | spec:983 |
| spec:984 (`edit-set` disabled during load) | `build-input.tsx` edit-set `disabled={false}` | spec:984 |
| spec:980 (`edit-set` enabled with set open) | edit-set `disabled={true}` | spec:980 |
| spec:986 (`new-set` enabled after release) | new-set `disabled={busy \|\| <2 set-member elements in the DOM>}` | spec:986 |
| spec:987 (`edit-set` enabled after release) | same condition on edit-set | spec:987 |
| spec:834 (picker after 412 is `Bravo, Alpha`) | `pages/apps/aoe4-build-order.tsx` 412 branch: replace the `chooseEntry` reload with a name-only entry refresh plus `rememberSet` revision 2 | spec:834 |
| spec:548 (picker after create) | `set-form.tsx:28` `.slice(0, 1)` on members | spec:548 |
| spec:552 (fresh context label `Rush vs boom (shared)`) | `build-library.ts:133` `shared` ignores set entries | spec:552 |
| spec:553 (fresh context picker labels) | `set-open.ts` `memberEntry` appends ` (shared)` to the name of a non-mine member | spec:553 |
| spec:746 (fresh context after second rename) | `updateBuildSet(openSetId, {...request, name: 'Renamed set'}, ...)` | spec:746 |
| spec:686 (`new-set` visible with no set open) | `build-input.tsx` new-set rendered only while the picker is in the DOM | spec:686 |
| spec:688 (`edit-set` visible after choosing the set again) | `showEntry` adds the open set to `refusedSets` | spec:688 |

Claim rows:
- spec:652-660 "stays in My sets and under Build sets" is an item unchanged this pass and was not re-broken.
- spec:670 claim "new-set shows in every state": spec:672 (set mine open), spec:679 (shared set open), spec:686 (no set open); the break for spec:686 is in the table. The first two are unchanged items.
- spec:974 (disabled in flight, enabled after): claim "disabled while in flight" is spec:983 and 984, claim "enabled after" is spec:986 and 987.

The assertions at spec:545, 679 and 980 each fail first under a different break in this run and are not independent rows beyond what is listed. The fresh-context assertions at spec:552 and 553 also check what the local page already shows. Their breaks (N, O) are fresh-only paths, since any server-side break fails the local page first.

## Invariant check
- A1, A2 and A3 are not touched: spec and docs only.

## Unverified assumptions added
- None.

## Defects fixed
- None in production code; no code changes this pass.

## Out-of-scope findings
- None.

## Verdict
verdict: needs_review
tip: f403e9f883b31f32486224851ee3ce0daa2c85c2
