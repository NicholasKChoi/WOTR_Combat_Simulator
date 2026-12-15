# SGS-242 review 6

- Ticket: SGS-242 (Show the data patch on results and flag a save from another patch), Feature, risk standard, M15.
- Branch `sgs-242-data-patch-line-and-notice`, base `origin/main`, tip reviewed `2037df53c9c82e297ff1800066629e2c7d85d16f` (one commit). Full review (first review of this ticket, not delta mode).
- Scratch: `worktrees/review-sgs-242-data-patch-line-and-notice` (removed after this report).

## Blocking findings

None.

## Acceptance criteria

1. `olderPatchSaves` table: **pass**. `patch-notice.test.ts:13-31` has rows for lower, higher, equal, absent, empty, and a mixed list with a duplicate label (`['Z','A','Z']`), so sorting, de-duplicating, or counting an absent patch as different would fail it. `patch-notice.ts:17` is `dataPatch !== undefined && dataPatch !== current`, plain inequality.
2. Opened-saves builder (`openedSaves`): **pass**. `patch-notice.test.ts:47-93` covers the selected entry, a template, an entry with no loaded version, no recorded patch, nothing selected, set first then members in member order with the unavailable member skipped, a re-saved member through `currentMember`, and independence from the selected entry. Active position is not an input to `openedSaves`, so the list cannot depend on it.
3. `linkEntry`/`namedEntry`/`savedMineEntry` carry the patch, have no field without one, and `isEdited` ignores it: **pass** (`build-library.test.ts:153-165`, `:265`; `patchOf` at `build-library.ts:59`).
4. `DataPatchLine` / `OlderPatchNotice` static render: **pass** (`data-patch.test.ts`). It checks the exact line text, empty output for no differing save, the current patch, each label and patch in input order, the testid, `role="status"`, no alert role, no tabindex, no control, and that a save at the current patch or with no patch is not named.
5. Spec, the patch line on the real page, read from the snapshot, for the default build, `?b=`, `?n=` and `?s=`, before any result exists, and as the element right after `results-heading`: **pass by reading** (`aoe4-data-patch.spec.ts:82-138`; the implementer's run gave 29 passed). The UI inspection confirmed `nextElementSibling` is `data-patch` at all three widths.
6. Spec fixtures: an older record of each kind (`?b=`, named, set) shows the notice; no patch and the current patch show none: **pass by reading** (`:140-176`; records are seeded through the API and `setStoredPatch` on the stored file).
7. Spec, lifetime on an older named build (edit, template, choose again, Rename, Save a new version plus reload, Save as copy): **pass by reading** (`:187-240`).
8. Spec, sets: **pass by reading** (`:243-347`). It covers set first then only the older member, a member switch, an unavailable member, a rename-only save with no re-read, a 403 refusal, a 412 re-read that leaves the notice unchanged, and a member save. See note 1 on the unavailable-member assertion.
9. Spec, layout at 1200, 1280 and 1800 px: **pass by reading** (`:349-404`). It reads same parent, above, same width, after the error, and both overflows in one evaluate under `expect.poll`, then checks that the split fills the viewport and that Tab skips the notice. The inspection agrees: notice width equals split width (1086/1086 at 1200 and 1280, 1266/1266 at 1800), and there is no document overflow.
10. Pre-existing specs keep their assertions and pass: **unverified** for the run, since acceptance-test runs them. By reading: the diff touches none of `aoe4-split-scroll`, `aoe4-split-tab-order`, `aoe4-min-width`, `aoe4-build-sets` or the compare-table-fit spec. `results-heading` is still the first child of the results panel's first child, because `DataPatchLine` is inserted after it (`pages/apps/aoe4-build-order.tsx:650-653`).
11. Docs: **pass**. I read each changed sentence in `docs/aoe4-build-order-ui.md` (Page, Data patch line, Key results panel, Saving a build and opening it by link, the Older-patch notice paragraph and the lifetime paragraph, Build sets) and the new `ARCHITECTURE.md` row against the code:
    - The notice is a direct child of the section after `saved-build-error` (`:596-599`).
    - `recordCreated`, `recordUpdated` and the `saveEditedSet` success branch stamp `catalog.dataPatch` (`:437`, `:450`, `:508`).
    - `recordRenamed` keeps the patch through `withRenamedEntry`.
    - The 412 path re-reads through `chooseEntry`, then `showSet` (`:511-516`).
    - A member switch changes only `active`.
    - The two code comments (`LoadedVersion.dataPatch`, `OpenSet.dataPatch`) hold.
12. `npx tsc --noEmit`: **pass** (I ran it in the scratch).
13. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. The patch comes from `catalog.dataPatch` (the snapshot's `source.patch`). No number is added to simulation code.
- A2 (resources never negative): holds. No simulation input or engine code changes.
- A3 (determinism): holds. Nothing reaches the simulation path. The notice is a `useMemo` over existing state, with no timer or randomness.
- S1 to S3: not touched (no shared-code paths; no cross-app import; no new numeric input).

## spec-checklist

- Contracts: `olderPatchSaves`, `PatchedSave`, `DataPatchLine`, `OlderPatchNotice`, `data-patch`, `older-patch-notice` and `dataPatch` match design/M15.md Contracts (Notice) exactly. The extra exported `openedSaves`/`OpenSetPatch` is the builder Scope item 1 asked for, and the report names it. No seam the design names is closed off.
- Scope: nothing out of scope is implemented (no API, record, OpenAPI or catalog change, no re-save button, no help-dialog edit). Nothing touches `golang/`.
- No open question is answered with an invented constant.
- Naming: names state intent; no dead enum values.
- A1 to A3: as above.

## Mutation record check

- `mutation-items.sh <task checkout> origin/main` gives `at 2037df53c9c82e297ff1800066629e2c7d85d16f 03a333fa8398c24d`. This equals the hash quoted in `SGS-242-implementer-5.md`. No acceptance-test report of this ticket exists.
- Every item the script prints has a row with a failing `file:line` that is the item's own. That covers 63 spec items and 51 unit items across `patch-notice.test.ts`, `data-patch.test.ts` and `build-library.test.ts`.
- Name claims have claim rows. For example: `:187` has edit, (edited), template, choose again, rename name, rename patch; `:353` has same parent, width, overflow, after error, fill, Tab; `data-patch.test.ts:51` has testid, status, no alert, no tabindex, no control.
- Pre-existing test edited: `acceptance/aoe4-record-data-patch.spec.ts`. Only its file-local `setStoredPatch` moved into `acceptance/helpers.ts`, with the same store path, since `__dirname` is `acceptance/` in both. No assertion changed, which the ticket's rule for existing tests allows.

## Lint

`npx tsc --noEmit && npm run lint:dup`: zero type errors and 0 jscpd clones (213 files). `npx next build` passed in the scratch, with the page prerendered as SSG. The three new and edited unit files plus `set-open.test.ts` pass: 140 tests.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md; section skipped.

## UI inspection

- Setup: served the task checkout with `npx next dev -p 3517` through `serve.sh` (the start, inspection and stop were one sandboxed command, `$TMPDIR/review-SGS-242/inspect.sh`). Stubbed GETs with `page.route`, so nothing was written to the checkout.
- Views: default build; `?n=` named build with a 100-character unbroken name at 17.0.12182; `?s=` set at 17.0.12182 with an older and a current member. Each loaded at 1200, 1280 and 1800 px wide (800 px tall).
- Overflow (clipped or visible) on the notice, its children and the patch line: none.
- Overlap of notice/split, notice/error, line/heading: none. Document horizontal overflow: none at any width.
- Mid-word wrap: only inside the 100-character unbroken name (`LI at 82` at 1200/1280, `at 96` at 1800). The ticket asks for this through `overflow-wrap: anywhere` so the name cannot overflow, so it is not a defect. The set view and normal names wrap nowhere.
- Computed style of the notice: Bootstrap alert-info (background `rgb(207, 244, 252)`, text `rgb(5, 81, 96)`), `display: block`. The patch line reads `Game data: patch 17.1.12388`.
- Screenshots read: `named-long-1200.png` (the notice is full width above both columns, the name wraps inside the box, and the patch line sits under Results), `set-1280.png` (Opening set then Older member, Current member not named), `default-1800.png` (no notice; the patch line sits between Results and Key results).
- `serve.sh stop 3517` reported the port free.

## Conventions

- `data-patch.tsx` uses `cn` and one module class plus the Bootstrap `alert alert-info` component classes on the notice. Spacing utilities sit on the inner `p`/`ul` only, so module CSS and utilities are not mixed on one element (REPO.md checklist). This matches `.saveNotice` usage in `workbench.module.css:238`.
- Unit tests use the 4-space, `it.each`-table style of `build-library.test.ts`.
- The spec follows the exemplars: layout read in one evaluate under `expect.poll` (LESSONS.md), shared setup imported from `acceptance/helpers.ts`, and per-source and per-record loops instead of copied blocks.
- Local `seedMyBuilds`/`seedMySets` mirror the per-spec seeders in `aoe4-build-sets.spec.ts:97-100,425` and `aoe4-my-builds.spec.ts:101` (no shared helper exists).
- `confirmDiscard` dialogs are accepted with `page.once('dialog', ...)` as in 7 other specs.

## Non-blocking notes

1. `acceptance/aoe4-data-patch.spec.ts:274`: `expect(before).not.toContain('unavailable')` fails only if an unavailable member were listed with a label containing the lowercase word "unavailable" *and* a recorded patch. An unavailable member has no record and so no patch, which means `olderPatchSaves` drops it whatever label it gets. The unit test `patch-notice.test.ts:72` pins the skip exactly. A sharper spec check would assert that the notice's list holds exactly two items, or that it does not contain `MISSING_ID`. Not raised as blocking: a production change can still fail the check, and the claim is covered at the unit layer.
2. `docs/aoe4-build-order-ui.md` lifetime paragraph: "A failed save changes nothing." comes right after the build-save sentences and is true for build saves (a named-build conflict only locks, in `save-build.tsx:181`). The next sentence states the set-save 412 re-read. "A failed build save changes nothing." would remove any reading that it covers set saves.
3. A "Copy link" (`?b=`) save made from an opened older `?b=` link does not change the selected link entry's patch. That matches the ticket, which stamps only named-build and set saves; noted for completeness.

## Coverage

- Files reviewed: all 13 in the diff: `ARCHITECTURE.md`, `acceptance/aoe4-data-patch.spec.ts`, `acceptance/aoe4-record-data-patch.spec.ts`, `acceptance/helpers.ts`, `build-library.ts` and `.test.ts`, `data-patch.tsx` and `.test.ts`, `patch-notice.ts` and `.test.ts`, `workbench.module.css`, `docs/aoe4-build-order-ui.md`, `pages/apps/aoe4-build-order.tsx`.
- Also read for the data path: `set-open.ts` (`currentMember`, `memberEntry`), `withLoadedEntry`/`withRenamedEntry`, `save-build.tsx` save, rename and conflict flow, and `saveEditedSet`.
- REPO.md review checklist: Every diff (next build run; page loaded on `next dev` via the inspection), AoE4 build order (no copied helper or constant; UI screenshotted at 1200, 1280 and 1800; no horizontal overflow; the notice is not sticky, so the 60% rule does not apply; `cn` used; no utilities mixed with module CSS on one element).
- Not run: acceptance specs, which belong to acceptance-test. Criteria 5 to 10 are judged by reading and by the implementer's run record.

## Verdict
verdict: APPROVE
tip: 2037df53c9c82e297ff1800066629e2c7d85d16f
