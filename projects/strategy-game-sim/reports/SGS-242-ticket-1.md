# SGS-242 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-242-data-patch-line-and-notice.md`

## Summary

"Show the data patch on results and flag a save from another patch" (Feature, M15, component aoe4-build-order, Risk standard, about 140 business-logic lines, Depends on SGS-241, On merge none, 0 open questions).

- New modules: `patch-notice.ts` (`PatchedSave`, `olderPatchSaves`, and one pure builder of the opened-saves list) and `data-patch.tsx` (`DataPatchLine`, `OlderPatchNotice`).
- `LoadedVersion` gains an optional `dataPatch`. `linkEntry`, `namedEntry` and `savedMineEntry` fill it. `savedMineEntry` takes the patch as an optional trailing argument, so existing four-argument calls and tests still type-check.
- The page wires four things:
  - `DataPatchLine` goes directly after `results-heading`.
  - `OlderPatchNotice` goes full width directly after `saved-build-error`.
  - `OpenSet.dataPatch` is filled from the set record.
  - On a successful save, `recordCreated`, `recordUpdated` and the `saveEditedSet` success branch set the patch to `catalog.dataPatch`. A failed save changes nothing.
- Design questions 1-4 are applied as the manager stated.
- Question 5 (wording) is fixed in the ticket: `Results use the current game patch (<current>). Saved on another patch: <label>, patch <recorded>; ...`.
- "Differs" is plain inequality, so a record from a later patch is also flagged. The wording says "another patch" for that reason, not "older".
- Criteria cover:
  - unit tables for `olderPatchSaves` and the list builder, entry builders, and static renders;
  - a new Playwright spec for the line, the notice, its lifetime (edit, template, Rename, Save a new version, Save as copy), sets (order, member switch, unavailable member, set save, failed set save, member re-save) and layout at 1200, 1280 and 1800 px, including a 100-character unspaced name and the split-fills-viewport check;
  - pre-existing specs unchanged;
  - docs and `tsc`.

## Diagrams

None. The change is single-component and outside the core control loop.

## Open questions

None.

## Overlap and ordering

- SGS-241 is a Depends-on. It is still a `draft` with no branch, so I read its ticket Scope for the end-state names and read `origin/main` for everything else.
- SGS-239 and SGS-240 are open but share no file with this ticket.
- I dropped `docs/aoe4-build-order.md` "Patch policy" from Scope. SGS-241 owns it and it stays true, which also avoids a `sibling-overlap` with the cost-key ticket (SGS-239) that edits another paragraph of that file.
- `page-help.tsx` is out of scope because no statement in it becomes untrue.

## Notes for the implementer and gates

- Fixtures that save (Save a new version, Save as copy, set PUT) need the real routes, so those records must be stored files rewritten after creation. The file store reads each record with `readFileSync` per request (`lib/aoe4-build-order/build-store.ts`). No existing spec writes a stored file. They only read one, as `aoe4-build-sets-behavior.spec.ts` does. The new spec exercises the rewrite for real, so Unverified assumptions is `none`.
- Layout facts checked at the base:
  - `saved-build-error` is a direct child of the page section, above `WorkbenchColumns`.
  - `.workbenchSplit` height is `calc(100dvh - run bar)`, so a notice above it adds page scroll the way the error alert does.
  - `aoe4-split-scroll.spec.ts` pins `results-heading` as the first child of the results panel's first child, so the patch line goes after it.

## Lint

`ticket-lint.py --graph ... --spec <code repo> origin/main` exits 0. One warning stands: `review-only` on the docs criterion, which is allowed for text no test can run. Lint's new-file path complaint was fixed by marking the modules new.

## Check of criteria that name commands

None of the criteria runs a grep or other search command.

## Scratch checkouts

None created.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-242-data-patch-line-and-notice.md
risk: standard
questions: 0
