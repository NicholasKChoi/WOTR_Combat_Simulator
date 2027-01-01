# SGS-285 implementer report 2

- Ticket: SGS-285
- Branch: sgs-285-help-accuracy-section (local, not pushed)
- Tip: 4e1ccb414b53f952cdf42390437fca24da8a4c6a (base origin/main 1b968e0)
- Checkout: /home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-285-help-accuracy-section
- Author and committer: NicholasKChoi <choinickolas@gmail.com>, set for this one commit; git config unchanged.

## Files

- components/apps/aoe4-build-order/page-help.tsx: new last section `help-accuracy`, read from `guides/summary.json`; `missText` shows a null miss as "not reached".
- components/apps/aoe4-build-order/page-help.test.ts: section count 8, accuracy tests, `summary.json` mocked with distinct values.
- acceptance/aoe4-help-modal.spec.ts: section count 8, one new test for the accuracy section.
- docs/aoe4-build-order.md: "Calibration and cross-check" says how close guides are followed.
- docs/aoe4-build-order-ui.md: "Help dialog" lists the accuracy section.
- data/aoe4-build-order/README.md: "Guides" says how close guides are followed.

## Tests

- `npm test`: 156 files passed, 1 skipped; 5220 tests passed, 2 skipped (the accepted Blob live tests).
- acceptance/aoe4-help-modal.spec.ts, single file: 16 passed. Command, through run-command.py: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && timeout 500 npx playwright test acceptance/aoe4-help-modal.spec.ts`.
- The rest of the acceptance suite was not run. The eleven failures already on main were not touched.
- What the tests encode: the section is last and says there is no check against real games; each number comes from the summary file and sits beside what it counts; a null Feudal or Castle miss reads "not reached" on its own; the section can be scrolled to in the dialog. A1 to A3 are not affected.

## Pre-existing tests edited

Rule for all: the ticket's "one that pins the dialog's section count or the list of sections takes the new value, including its title".

- page-help.test.ts: "has seven sections..." renamed to "has eight sections...", length 7 to 8.
- aoe4-help-modal.spec.ts: `SECTION_COUNT` 7 to 8; two test names "seven" to "eight".

## Doc claims

Help dialog (page-help.tsx):
- "The simulator is not checked against real games." Ticket Scope; the only accuracy checks in `lib/aoe4-build-order/guides/` compare with published guides.
- "It is compared with published build guides, at checkpoints: times and counts a guide gives." `guides/compare.ts:compareGuide`, `guides/guide-schema.ts` checkpoint kinds.
- "The simulator runs on game data from patch {patch}; the guides were written for various patches." `summary.ts:GuideSummary.patch`; the `patch` fields of the guide files differ.
- "Guides counted / Checkpoints counted / within the default limits / needed an exception, a wider limit recorded with its reason" `summary.ts:summarizeGuides`; `guide-schema.ts` `tolerance {value, cause, reason}`.
- "A miss is how far the simulator's time is from a guide's, early or late." `summary.ts:ageMiss` (`Math.abs`).

docs/aoe4-build-order.md:
- "Each enforced guide checkpoint is held to its default limit or a recorded exception." `guides/guides.test.ts` strict tolerance test.
- "The patch of the game data the guides ran on and the results are in `data/aoe4-build-order/guides/summary.json`, which the page's help dialog shows." `summary.ts:GuideSummary`, page-help.tsx `ACCURACY`.
- "The simulator is not checked against real games." As above.

docs/aoe4-build-order-ui.md:
- "...and, in its last section, how close the simulator is to published guides, with numbers read from the committed `data/aoe4-build-order/guides/summary.json` and not computed by the page." page-help.tsx imports the JSON and only the `GuideSummary` type.

data/aoe4-build-order/README.md:
- "The simulator follows the stored guides this closely: each enforced checkpoint is held to its default limit or a recorded exception, both described below." `guides/guides.test.ts`.
- "The guides are run on the game data patch that `guides/summary.json` records, whatever patch each guide was written for." `summary.ts:GuideSummary.patch`.
- "The simulator is not checked against real games. The page's help dialog reads that file." page-help.tsx import.

Code comment (page-help.test.ts): "Values unlike the committed ones and unlike each other, so a typed or swapped number shows." The mocked values in that file against `guides/summary.json`.

## Pinned outputs

None. No test pins an engine result.

## Commands

- Codegen: none set.
- Build (`link-node-modules.sh . && npx next build`): passed.
- Lint (`npx tsc --noEmit && npm run lint:dup`): passed, 0 clones.
- `git diff --stat` shows only the six files above.

## Invariant check

- A1: upheld. No game number is in code; the page reads the summary file.
- A2, A3: not touched.

## Mutation checks

`at 4e1ccb414b53f952cdf42390437fca24da8a4c6a 3e34c6a0fa184788`

Run in the `mutate-SGS-285` scratch (removed afterwards). Provisioned there with `link-node-modules.sh . && npm run acceptance:setup`. `tree-record.py` on the task checkout: before, empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after, the same. Each break was reset with `git checkout` and `git diff --exit-code` before the next.

In the tables, `tsx` is components/apps/aoe4-build-order/page-help.tsx and `css` is components/apps/aoe4-build-order/step-annotation.module.css.

| item | break | failed at |
|---|---|---|
| acceptance/aoe4-help-modal.spec.ts:213 | tsx:129 remove the accuracy section | acceptance/aoe4-help-modal.spec.ts:217 |
| claim acceptance/aoe4-help-modal.spec.ts:213 button is enabled | tsx:36 effect disables the help button while a build issue shows | acceptance/aoe4-help-modal.spec.ts:222 |
| claim acceptance/aoe4-help-modal.spec.ts:213 opens eight sections | tsx:129 remove the accuracy section | acceptance/aoe4-help-modal.spec.ts:217 |
| claim acceptance/aoe4-help-modal.spec.ts:213 with no result | tsx:39 opening with no chart table drops the last section (failed as "no result, run loading") | acceptance/aoe4-help-modal.spec.ts:224 |
| claim acceptance/aoe4-help-modal.spec.ts:213 with a syntax error | tsx:39 opening with a build issue drops the last section (failed as "syntax error") | acceptance/aoe4-help-modal.spec.ts:224 |
| claim acceptance/aoe4-help-modal.spec.ts:213 while a run loads | tsx:39 opening with a chart and a run in flight drops the last section (failed as "run loading") | acceptance/aoe4-help-modal.spec.ts:224 |
| acceptance/aoe4-help-modal.spec.ts:257 | tsx:129 remove the accuracy section | acceptance/aoe4-help-modal.spec.ts:267 |
| claim acceptance/aoe4-help-modal.spec.ts:257 eight sections | tsx:129 remove the accuracy section | acceptance/aoe4-help-modal.spec.ts:267 |
| claim acceptance/aoe4-help-modal.spec.ts:257 labelled | tsx:19 accuracy heading id no longer matches `aria-labelledby` | acceptance/aoe4-help-modal.spec.ts:274 |
| claim acceptance/aoe4-help-modal.spec.ts:257 legend in the third | tsx:81 move `StepKindLegend` to the fourth section | acceptance/aoe4-help-modal.spec.ts:278 |
| claim acceptance/aoe4-help-modal.spec.ts:257 matches the run cells border colours | css:19 legend badges get their own left border colour | acceptance/aoe4-help-modal.spec.ts:284 |
| acceptance/aoe4-help-modal.spec.ts:317 | tsx:61 accuracy section moved first | acceptance/aoe4-help-modal.spec.ts:322 |
| claim acceptance/aoe4-help-modal.spec.ts:317 scrolling to the last section | tsx:61 accuracy section moved first | acceptance/aoe4-help-modal.spec.ts:322 |
| claim acceptance/aoe4-help-modal.spec.ts:317 shows the accuracy text | tsx:135 "Guides counted:" becomes "Guides:" | acceptance/aoe4-help-modal.spec.ts:334 |
| claim acceptance/aoe4-help-modal.spec.ts:317 committed patch | tsx:132 patch typed as 15.0.1 | acceptance/aoe4-help-modal.spec.ts:334 |
| claim acceptance/aoe4-help-modal.spec.ts:317 committed counts | tsx:135 checkpoint count typed as 47 | acceptance/aoe4-help-modal.spec.ts:334 |
| acceptance/aoe4-help-modal.spec.ts:322 | tsx:61 accuracy section moved first | acceptance/aoe4-help-modal.spec.ts:322 |
| acceptance/aoe4-help-modal.spec.ts:323 | tsx:18 accuracy section fixed at top 100, on screen without scrolling | acceptance/aoe4-help-modal.spec.ts:323 |
| acceptance/aoe4-help-modal.spec.ts:325 | tsx:18 accuracy section fixed at top -9999, out of reach | acceptance/aoe4-help-modal.spec.ts:325 |
| acceptance/aoe4-help-modal.spec.ts:326 | tsx:60 scrolling the content hides the last section | acceptance/aoe4-help-modal.spec.ts:326 |
| acceptance/aoe4-help-modal.spec.ts:334 | tsx:132 patch typed as 15.0.1 | acceptance/aoe4-help-modal.spec.ts:334 |
| components/apps/aoe4-build-order/page-help.test.ts:42 | tsx:129 remove the accuracy section | components/apps/aoe4-build-order/page-help.test.ts:43 |
| claim components/apps/aoe4-build-order/page-help.test.ts:42 eight sections | tsx:129 remove the accuracy section | components/apps/aoe4-build-order/page-help.test.ts:43 |
| claim components/apps/aoe4-build-order/page-help.test.ts:42 each labelled by an h3 | tsx:19 accuracy heading rendered as h4 | components/apps/aoe4-build-order/page-help.test.ts:47 |
| claim components/apps/aoe4-build-order/page-help.test.ts:42 inside it | tsx:17 accuracy h3 rendered before its section | components/apps/aoe4-build-order/page-help.test.ts:47 |
| components/apps/aoe4-build-order/page-help.test.ts:43 | tsx:129 remove the accuracy section | components/apps/aoe4-build-order/page-help.test.ts:43 |
| components/apps/aoe4-build-order/page-help.test.ts:94 | tsx:61 accuracy section moved first | components/apps/aoe4-build-order/page-help.test.ts:96 |
| claim components/apps/aoe4-build-order/page-help.test.ts:94 ends with the accuracy section | tsx:61 accuracy section moved first | components/apps/aoe4-build-order/page-help.test.ts:96 |
| claim components/apps/aoe4-build-order/page-help.test.ts:94 says not checked against real games | tsx:131 "not checked" becomes "checked" | components/apps/aoe4-build-order/page-help.test.ts:98 |
| components/apps/aoe4-build-order/page-help.test.ts:96 | tsx:61 accuracy section moved first | components/apps/aoe4-build-order/page-help.test.ts:96 |
| components/apps/aoe4-build-order/page-help.test.ts:97 | tsx:129 title becomes "Accuracy" | components/apps/aoe4-build-order/page-help.test.ts:97 |
| components/apps/aoe4-build-order/page-help.test.ts:98 | tsx:131 "not checked" becomes "checked" | components/apps/aoe4-build-order/page-help.test.ts:98 |
| components/apps/aoe4-build-order/page-help.test.ts:101 | tsx:132 patch typed as the committed 17.1.12388 | components/apps/aoe4-build-order/page-help.test.ts:110 |
| claim components/apps/aoe4-build-order/page-help.test.ts:101 states each value | tsx:135 guide count sentence dropped | components/apps/aoe4-build-order/page-help.test.ts:110 |
| claim components/apps/aoe4-build-order/page-help.test.ts:101 from the summary file | tsx:132 patch typed as the committed 17.1.12388 instead of read | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:102 | tsx:132 patch typed as the committed 17.1.12388 | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:103 | tsx:135 guide count typed as 5 | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:104 | tsx:135 checkpoint count typed as 48 | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:105 | tsx:136 within-default and exception counts swapped | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:106 | tsx:136 exception count typed as 8 | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:107 | tsx:139 Feudal miss typed as 23 s | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:108 | tsx:139 Feudal and Castle misses swapped | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:110 | tsx:132 patch typed as the committed 17.1.12388 | components/apps/aoe4-build-order/page-help.test.ts:110 |
| components/apps/aoe4-build-order/page-help.test.ts:113 | tsx:14 null miss shown as "0 s" | components/apps/aoe4-build-order/page-help.test.ts:121 |
| claim components/apps/aoe4-build-order/page-help.test.ts:113 null miss reads as not reached | tsx:14 null miss shown as "0 s" | components/apps/aoe4-build-order/page-help.test.ts:121 |
| claim components/apps/aoe4-build-order/page-help.test.ts:113 keeps the other age's number | tsx:140 Castle reads not reached when Feudal is null | components/apps/aoe4-build-order/page-help.test.ts:122 |
| components/apps/aoe4-build-order/page-help.test.ts:114 | tsx:139 Feudal null shown as 0 s | components/apps/aoe4-build-order/page-help.test.ts:121 |
| components/apps/aoe4-build-order/page-help.test.ts:115 | tsx:140 Castle null shown as 0 s | components/apps/aoe4-build-order/page-help.test.ts:121 |
| components/apps/aoe4-build-order/page-help.test.ts:121 | tsx:139 Feudal null shown as 0 s | components/apps/aoe4-build-order/page-help.test.ts:121 |
| components/apps/aoe4-build-order/page-help.test.ts:122 | tsx:139 Feudal reads not reached when Castle is null | components/apps/aoe4-build-order/page-help.test.ts:122 |

## Other

- Unverified assumptions added: none.
- Defects fixed in code this ticket changes: none.
- Out-of-scope findings: none.

## Verdict
verdict: needs_review
tip: 4e1ccb414b53f952cdf42390437fca24da8a4c6a
