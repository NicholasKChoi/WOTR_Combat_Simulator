# SGS-285: Say in the help dialog and the docs how close the simulator is to published guides

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M21
- **Priority**: medium
- **Risk**: low
- **Invariants**: A1, A2, A3 (AoE4 Build Order Simulator)
- **Unverified assumptions**: none
- **LOC estimate**: 40 (one new `HelpSection` with its number formatting in `page-help.tsx`; tests and docs excluded)
- **Depends on**: SGS-284
- **On merge**: none
- **Source**: milestone criterion M21.6; design/M21.md (Contracts `GuideSummary`, Behavior rules `page`)

## Context

The simulator is compared with published build guides, but the page does not say how close it comes or that this is not a check against real games. The help dialog states it from the committed summary file, so the numbers the reader sees are the ones the guide comparison produced.

## Scope

**`components/apps/aoe4-build-order/page-help.tsx`**: a new `HelpSection` with id `help-accuracy` and title `How close is this to a real game?`, last in the dialog. `PageHelp` keeps its signature.
- It states, from `data/aoe4-build-order/guides/summary.json` (added by SGS-284): the patch (`patch`), how many guides and checkpoints are counted (`guides`, `checkpoints`), how many checkpoints are within the default limits (`withinDefault`), how many needed an exception (`withinException`), and the largest Feudal and Castle miss (`feudal.largestMissSeconds`, `castle.largestMissSeconds`). It also says that the simulator is not checked against real games.
- `patch` is the patch of the game data the simulator runs on. The guides were written for various patches, so the text does not present it as theirs.
- A miss is the largest difference in either direction (early or late), in seconds. A `null` miss reads as not reached.
- No number is typed into the component. From `data/` and `lib/aoe4-build-order/guides/` (new in the guide tickets) it imports only the summary JSON and the `GuideSummary` type (`guides/summary.ts`, new in SGS-283), so no guide or engine code joins the page bundle.
- Static text in paragraphs, as the other sections are: no control, link, state or keyboard change.

**Existing tests**, unit and acceptance: one that pins the dialog's section count or the list of sections takes the new value, including its title; the others keep their assertions. Examples: `page-help.test.ts` ("has seven sections") and `acceptance/aoe4-help-modal.spec.ts` (`SECTION_COUNT` and the two test names that say "seven").

**Docs** (state rules and where the numbers are recorded, not the counts, misses or patch number):
- `docs/aoe4-build-order.md`, "Calibration and cross-check" (as SGS-284 leaves it): lacks how close the simulator follows guides. Say that each enforced guide checkpoint is held to its default limit or a recorded exception, that the patch and the results are in `guides/summary.json` (new in SGS-284) and shown in the help dialog, and that the simulator is not checked against real games.
- `docs/aoe4-build-order-ui.md`, "Help dialog": the list of what the dialog explains lacks the accuracy section; add it, with its numbers coming from the committed summary file and not computed by the page.
- `data/aoe4-build-order/README.md`: where it describes the guides, say how close the simulator follows them (the same rule), on which patch (the one the new `summary.json` of SGS-284 records), that it is not checked against real games, and that the help dialog reads that file.

**Out of scope:** any change to `summary.json`, `summarizeGuides`, the `guide-check` command, guide files or game numbers; per-guide or per-checkpoint detail on the page; a line beside the results.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The help dialog's last section is `help-accuracy`, headed `How close is this to a real game?`, and says the simulator is not checked against real games; a unit test on the static markup covers it.
- [ ] A unit test renders the section from summary values that differ from the committed ones, and finds the patch, guide count, checkpoint count, within-default count, exception count, Feudal miss and Castle miss, each tied to what it counts. It fails if a number is typed into the component or two of these are swapped.
- [ ] A unit test shows that a `null` Feudal or Castle miss reads as not reached, each on its own, and that the other age still shows its number.
- [ ] An acceptance test opens the dialog and sees the accuracy section, visible after scrolling to it, with the patch and counts of the committed `summary.json`.
- [ ] The model doc, the UI doc and the data README say what Scope lists under Docs.
- [ ] No INVARIANTS.md regressions

## Open questions

none
