# SGS-226 implementer report 11 (Rework 2)

- Ticket: SGS-226, branch `sgs-226-build-set-form`, tip `cd60ee3311bc6dc8f3f409847c29eaaa6769be4f` (on f403e9f, two commits: dec3993, cd60ee3), checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-226-build-set-form`.
- `checkout.sh task` reused the checkout at f403e9f. The checkout had no `origin/sgs-226-build-set-form` ref, so no pre-call record and no own-commit check.

## Files touched
- `acceptance/aoe4-build-sets.spec.ts`: the held-save spec, two unused locals removed, one assertion added.
- `pages/apps/aoe4-build-order.tsx`: removed the unused `type MyBuildEntry` import.

## Required fixes (all done)
- Held-save spec: both kinds start from `openMineSet`; create holds the POST and fills `fillNewSet(page, 'Left set', builds.slice(0, 1))`, edit keeps the PUT hold and rename. After Save, `select`, `new-set`, `edit-set`, `member 1` and `member 2` are asserted disabled for both kinds, with no `if (kind === 'edit')`.
- Deleted the unused `const responded = ...` in the change-members test.
- Replaced `const put = await putBuildSet(` with `await putBuildSet(`.
- Removed `type MyBuildEntry, ` from the `my-builds-storage` import.
- Mutation rows for the tests at `:520` and `:715` and for every item the fixes change: below.
- One addition beyond the checklist, needed so the "keeps the edit" claim of the `:715` test name has its own failing assertion: `await expect(textarea(page)).toHaveValue(EDITED_COPY_TEXT)` after the `Renamed set (edited)` assertion (spec:739). Without it no break failed that claim alone.

## Tests run
- `npx tsc --noEmit` clean; `lint:dup` 0 clones; `npm test`: 107 files passed, 1 skipped; 3498 passed, 9 skipped; `npx next build` succeeded. Codegen is not set.
- Acceptance spec file `acceptance/aoe4-build-sets.spec.ts` at the final tip: `bash run.sh <checkout> "npm run acceptance:setup; npm run acceptance -- acceptance/aoe4-build-sets.spec.ts"`: 55 passed.
- No unit tests added or changed; no pre-existing test edited. No pinned outputs.

## Doc claims
- None added or changed.

## Mutation checks
`mutation-items.sh` ran at the final tip and printed `at cd60ee3311bc6dc8f3f409847c29eaaa6769be4f eafe236c6bb69d7e`. The table was built from the run at dec3993 (`7850fc927b4b93b1`); the only test-file change since is the added assertion at spec:739, which is covered by its own row (the `setText('')` break). Item line numbers below are at the final tip (spec lines after 738 shifted by one from the dec3993 run; the rows cite final-tip lines).
Breaks ran in the `mutate-226` scratch of the branch. Provisioning: `link-node-modules.sh .` (absolute path to `bin/link-node-modules.sh`) and `npm run acceptance:setup`. Each break ran the one test with `npm run acceptance -- acceptance/aoe4-build-sets.spec.ts -g "<title>"`, then `git checkout -- <file>` and `git diff --exit-code`. `tree-record.sh` on the task checkout before the scratch: clean status listing (empty), hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after removing the scratch: empty listing, same hash. The task checkout was committed once between them (the spec:739 assertion), and the hash is over an empty diff, so it is identical. Scratch removed.

Held-save test `spec:992` ("a held {create,edit} disables new-set, edit-set, the select and the picker, and leaving aborts the request"; the create row and edit row both run each break; the first failing line is quoted for create):

| Item (file:line) | Break | Failing assertion |
|---|---|---|
| spec:992 (test, create kind) | `pages/apps/aoe4-build-order.tsx:615` picker `disabled={initialLoadInFlight \|\| choosing \|\| (setSaving && setForm === 'edit')}` (the rejected create-skips-picker implementation) | spec:1009 |
| spec:1006 (select disabled) | `aoe4-build-order.tsx` `busy = initialLoadInFlight \|\| choosing` (drops `setSaving`) | spec:1006 |
| spec:1007 (new-set disabled) | `build-input.tsx:149` new-set `disabled={false}` | spec:1007 |
| spec:1008 (edit-set disabled) | `build-input.tsx:153` edit-set `disabled={false}` | spec:1008 |
| spec:1009 (member 1 disabled) | the picker break above | spec:1009 |
| spec:1010 (member 2 disabled) | `set-member-picker.tsx:41` `disabled={(disabled && position === 1) \|\| name === null}` | spec:1010 |
| spec:1016 (claim: leaving aborts the request; create and edit rows) | `aoe4-build-order.tsx:332` drop `setSaveAbort.current?.abort()` | spec:1016 (both kinds) |

Test `spec:520` ("Save needs a name and slot 1, disables a pick in the other slots, creates the set and opens it"):

| Item (file:line) | Break | Failing assertion |
|---|---|---|
| spec:520 (test row) | `build-input.tsx:149` new-set gets `d-none` (no visible `new-set`, as at the base) | spec:522 |
| claim row, spec:520 "Save needs a name" | `set-form.tsx:33` drop `validBuildName(name) &&` | spec:532 (whitespace name with slot 1 picked) |
| claim row, spec:520 "and slot 1" | `set-form.tsx:33` drop `(picks[0] ?? NO_PICK) !== NO_PICK &&` | spec:528 |
| claim row, spec:520 "disables a pick in the other slots" | `set-form.tsx:41` `disabledOptionIds` returns `new Set<string>()` | spec:536 |
| claim row, spec:520 "creates the set" | `aoe4-build-order.tsx` `saveNewSet`: `const persisted = false && rememberSet(...)` (My sets never written) | spec:557 |
| claim row, spec:520 "opens it" | `aoe4-build-order.tsx` `saveNewSet`: delete the `startOpenSet(created.id, ...)` call | spec:545 |
| spec:557 side check (trim; not a name claim) | `set-form.tsx:22` `setRequest` sends `name` untrimmed | spec:557 |

Test `spec:715` ("a rename prefills the name and members, sends a PUT with the secret and revision, renames the entry and storage, reopens nothing and keeps the edit, and a second rename works"):

| Item (file:line) | Break | Failing assertion |
|---|---|---|
| spec:715 (test row) | every break below fails it; the first is the prefill name break | spec:724 |
| claim row, spec:715 "prefills the name" | `aoe4-build-order.tsx` `prefill` name `""` | spec:724 |
| claim row, spec:715 "prefills ... members" | `prefill` picks `openSet.ids.slice(0, 1)` | spec:726 |
| claim row, spec:715 "sends a PUT with the secret" | `updateBuildSet(..., setSecret.replace(/./, '0'), ...)` | spec:734 |
| claim row, spec:715 "sends a PUT with the ... revision" | `updateBuildSet(..., revision + 1, ...)` | spec:735 |
| claim row, spec:715 "renames the entry" | the entry map `{ ...entry }` (drops `name: request.name`) | spec:738 |
| claim row, spec:715 "renames the ... storage" | `rememberSet({ ..., name: 'Stale', ... })` | spec:740 |
| claim row, spec:715 "reopens nothing" | `if (changed) startOpenSet(...)` becomes `if (true) startOpenSet(...)` | spec:737 |
| claim row, spec:715 "keeps the edit" | after `setSetForm(null)` in the success path add `setText('')` (invalid build text, so no member or simulate request) | spec:739 |
| claim row, spec:715 "a second rename works" | drop the `setOpenSet(... revision: updated.revision ...)` line (second PUT sends the stale revision) | spec:743 |
| spec:746 (fresh context after the second rename) | previous pass: `updateBuildSet(... name: 'Renamed set')` | spec:746 (unchanged item, from report 9) |

The assertions at spec:725 and spec:727 are not given their own rows: spec:725 fails only together with 724/726 prefill breaks; spec:727 (slot 3 empty) was not re-broken this pass.

## Invariant check
- A1, A2 and A3 are not touched: one spec and one unused-import removal.

## Unverified assumptions added
- None.

## Defects fixed
- None in production code beyond the unused import removal.

## Out-of-scope findings
- None.

## Verdict
verdict: needs_review
tip: cd60ee3311bc6dc8f3f409847c29eaaa6769be4f
