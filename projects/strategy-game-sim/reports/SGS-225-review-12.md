# SGS-225 review 12

- Ticket: SGS-225 (Feature, risk high, Re-spec 2 + Rework 1), branch `sgs-225-open-build-set`, tip abe36787967701c730109dc3da9ee8f06c30ce55.
- Base: `origin/main` (not stacked). Full review of the branch (the bounced gate runs in full), plus a check of Rework 1's Required fix against the new tip. Review 10 reviewed bbdb86f; the delta `bbdb86f..abe3678` is one commit: `workbench.module.css:139` and one new test in `acceptance/aoe4-build-sets.spec.ts:379-393`.
- Scratch: `worktrees/review-sgs-225-open-build-set`, removed after this report.

## Blocking findings

None.

## Rework 1 Required fix

- [x] `components/apps/aoe4-build-order/workbench.module.css:139` - fixed. `.memberPicker` is `flex: 1 1 32rem` (was `18rem`).
- The new `member labels` test is in place, as dictated: `aoe4-build-sets.spec.ts:379` "at 1200 px a set of short names around an unavailable member cuts no name and keeps the run bar within its share".
  - Setup: `createNamedFixture` for `Fast castle` and `Feudal rush`, then `createSetAs(request, [first.id, MISSING_ID, third.id], client)`, with no long member.
  - It runs at `MIN_SUPPORTED_VIEWPORT`.
  - It asserts in one `expect.poll` over `readPicker` (:387-392) that `barShare` is `true` and `cut` is `[false, false, false]`.
- The test can fail. The implementer's row breaks `CSS:139` back to `flex: 1 1 18rem` (the bounced tip), and the test fails at AS:392 with `cut` true, true, true. This matches what my review-10 inspection measured at that tip: 62/74.
  - A separate break adds `min-height: 12rem` to `.memberPicker`. It fails the `barShare` field alone, so both claims in the test's name have their own break.
  - `AS:385` (count 3) has its own row: render only the loaded members, and the count is 2.
- The change touches nothing else. `git diff bbdb86f..HEAD` holds only these two hunks.

## Acceptance criteria

1. `initialBuildQuery`/`nextBuildQuery`: pass. Code: `build-query.ts:19-20,35-36`. Tests: `build-query.test.ts:15-19,33-37`, each row with a failing break.
2. `entryKey.set`, group order, set labels, `setEntry`/`mySetEntries`: pass. Code: `build-library.ts:27,36,77-83,133`. Tests: `build-library.test.ts:65,70,98,102,287`.
3. A member in My builds is `mine`, anything else is `shared`: pass. Code: `set-open.ts:28`. Test: `set-open.test.ts:84`.
4. Parallel loads, position order, first loaded member active: pass. Code: `set-open.ts:37-44`. Tests: `set-open.test.ts:67,77`. The rows that break `SO:37` (sequential loads) and `SO:43-44` (active is position 1) fail.
5. A 404 gives not-found, other failures give failed, all members failed gives failed, one loaded member opens: pass. Code: `set-open.ts:36,44`. Tests: `set-open.test.ts:100,112`.
6. Abort before the set reply: pass. Code: `set-open.ts:33-35`. Test: `set-open.test.ts:119`.
7. (respec 1) Abort while member replies are held, with each member signal aborted: pass. Code: `set-open.ts:37-38`. Test: `set-open.test.ts:130`.
8. (respec 1) Leaving the page during either load aborts it, and no console error: pass. Specs: `aoe4-build-sets.spec.ts:397,420`.
9. `useSetRuns` members use the loaded text and leave out the active member: pass. Code: `set-open.ts:54-68`. Tests: `set-open.test.ts:152,160,167`.
10. (respec 1) Run-list function over the three shown-result cases: pass. Code: `set-open.ts:84-99`. Tests: `set-open.test.ts:180,187,198,210,216`.
11. `SetMemberPicker` static render: pass. Test: `set-member-picker.test.ts:34,48,52`.
12. (respec 2) `title` and `aria-label` hold the full label for a `SAVED_NAME_MAX_CHARS` name: pass. Code: `set-member-picker.tsx:42-43`. Test: `set-member-picker.test.ts:42`.
13. (respec 2) Browser long labels at 1200 and 1800 px: pass. Specs: `aoe4-build-sets.spec.ts:341,362`. The inspection agrees for the long and mixed sets (below).
14. `?s=` in a fresh context: pass. Spec: `aoe4-build-sets.spec.ts:106`.
15. A My sets entry lists by its plain name, opens from the select, and asks the discard confirm first: pass. Spec: `aoe4-build-sets.spec.ts:124`.
16. Member switch with discard, no re-run of a member that stays, URL kept: pass. Spec: `aoe4-build-sets.spec.ts:181`.
17. Unavailable member disabled and drawing no line; 404 and all-failed sets; a failed choice keeps the current build: pass. Specs: `aoe4-build-sets.spec.ts:144,161,169`. After the fix, the unavailable button visibly reads `2. unavailable` at every width (inspection).
18. A non-set choice closes the set; Save copy closes it; Save version keeps `?s=`: pass. Specs: `aoe4-build-sets.spec.ts:204,216,261`.
19. (respec 1) A Save copy reply held across a text change keeps the set: pass. Spec: `aoe4-build-sets.spec.ts:228`.
20. (respec 1) A Save version reply after a switch updates the member it saved: pass. Spec: `aoe4-build-sets.spec.ts:272`. Code: `aoe4-build-order.tsx:427-432` with `currentMember` (`set-open.ts:54-58`).
21. A `storage` event re-reads Build sets and keeps the open set: pass. Spec: `aoe4-build-sets.spec.ts:292`.
22. Two-run chart smoke: pass. Spec: `aoe4-build-sets-compare.spec.ts:34,41,47,55`.
23. `createSetFixture`: pass. `acceptance/helpers.ts:482-488`, used by both specs.
24. Run bar within its share at 1200 px with the picker: pass. `barShare` is in the 1200 px polls (`aoe4-build-sets.spec.ts:353,392`). Inspection: 265 of 800 px (33.2%), 298 px (37.2%) when edited, and 265 of 720 px (36.8%).
25. Typecheck and `lint:dup`: pass (I ran them).
26. (respec 2) Docs: pass. The implementer's Doc claims (`SGS-225-implementer-11.md`) hold:
    - "sits in the run bar right after the select" is true in DOM and Tab order (`build-input.tsx:83`).
    - "a name that fits shows in full at any width" now also holds for sets with no long member (inspection, missing set).
    - The rest of the doc diff was checked in review 10 and is unchanged since bbdb86f.
27. (rework 1) Short names around an unavailable member at 1200 px: none cut, and the bar stays within 40%: pass. Spec: `aoe4-build-sets.spec.ts:379`. Inspection, missing set:
    - The names measure 74/74, 80/80 and 82/82 at 390, 1200, 1280 and 1800 px.
    - The bar is 265 px.
    - The picker is 663 px at 1200 and 843 px at 1800.
28. No INVARIANTS.md regressions: pass.

## Invariants touched

- A1: holds. No game number is added. The new values are CSS layout only.
- A2: holds. No spend path is touched.
- A3: holds. The simulation path is unchanged. `useSetRuns` and the auto-run post the same request shapes.
- S1-S3: not touched. No shared site code, no new app, no new numeric input. The S1 checklist item holds: the imports stay inside `components/apps/aoe4-build-order/` and `lib/aoe4-build-order/`.

## Linter and build

- `npx tsc --noEmit && npm run lint:dup`: 0 type errors, and jscpd found 0 clones. There is no ESLint config (REPO.md Tooling gaps).
- `npm test`: 106 files passed and 1 skipped (the pre-existing live blob test). 3453 tests passed and 15 skipped.
- `npx next build`: compiled, and `/apps/aoe4-build-order` is SSG.

## Mutation record

- `mutation-items.sh <task checkout> origin/main` gives `at abe36787967701c730109dc3da9ee8f06c30ce55 fa0d5fda7961697e`. That equals the hash in `SGS-225-implementer-11.md`, the newest implementer report. No acceptance-test report of this ticket exists, so the comparison applies.
- Every printed item has a row in implementer-11's table, including the new items AS:379 and AS:385. Each row's failing `file:line` is the item's own line, or that test's own assertion: through `openSetLink` for AS:90, through `expectSetUrl` for AS:93, and through `expectBothDrawn` for AC:30.
- The multi-line poll items, which the script does not print (AS:349-361, 370-376, 386-392), have a row for each claimed field.
- The rows carried over from implementer-9 cover items whose lines and text are unchanged. The production lines those rows break did not change in the delta.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`, so there are no bot findings.

## UI inspection

- Server: I served the task checkout with `next dev` on port 3981, with `BUILDS_LOCAL_DIR` pointing at my scratch dir, then stopped it (`serve.sh stop`: port free).
- Files: the script is `/tmp/claude-1000/review-SGS-225/r12/inspect.cjs`, run through `run-inspect.sh` in the same dir. The output (`report.json`) and the screenshots are in that dir too.
- Through the API I created four sets:
  - long: three 100-character names;
  - mixed: `Ab`, `Fast castle into knights` and a 100-character name;
  - missing: `Fast castle`, a missing id and `Feudal rush` (finding 1 of review 10);
  - medium: three names of 25-29 characters, new this pass.
- Each set was loaded by `?s=` at 390, 1200, 1280 (x720) and 1800 px, in these states: open, member 1 hovered, switched, and edited (at 1200 only).
- Clipped content:
  - Long set: every name is cut (151 of about 770 px at 1200/1280, 211 at 1800), each with `text-overflow: ellipsis`, as specified.
  - Mixed set: `Ab` is never cut. `Fast castle into knights` is cut at 1200/1280 (151/161) and shown in full at 1800 (161/161).
  - Missing set: nothing is cut at any width. This is the fix; at bbdb86f every name was cut.
  - Medium set: cut at 1200/1280 (156 of 180-195), and in full at 1800.
- Prefixes and widths: no prefix is cut, and no button is wider than a third of the picker.
- Layout: sibling overlap in the run bar, none. Words broken mid-word, none. Sideways document overflow, none at 1200 and above (390 scrolls sideways by design).
- States:
  - The pressed state moves with the switch.
  - The unavailable member is disabled at opacity 0.65.
  - When edited, the select reads `<set> (shared) (edited)`.
- Run bar: 265 px (33.2% of 800, 36.8% of 720) for every set, and 298 px (37.2%) when edited.
- Screenshots read:
  - `missing-1200-open.png`: the picker is on the select's row with three uncut labels; Duration, the view toggle and Save as copy move to the rows below.
  - `medium-1200-open.png`: the same layout with the medium names cut by an ellipsis.

## Non-blocking notes

- The medium set at 1200/1280 px: 25-29 character names are cut in a 663 px picker that shares the select's row. On a row of its own the picker would show them in full.
  - This meets the written rule, because each name overflows its own button (a third of the picker). It is not a fixed clip, because the same names show in full at 1800.
  - Giving the picker a full row (`flex-basis: 100%`) would trade this for a taller bar. That choice belongs to the design, not to this gate.
- Carried over from review 10, none changed by this rework:
  - `set-member-picker.tsx:20`: the swatch's `data-testid`/`data-dash` are read by no test.
  - `acceptance/helpers.ts:475-479`: `createSetAs` posts to `BUILD_SETS_PATH` itself, beside `postBuildSet` (:446), which takes no client.
  - `withRereadMyBuilds` resets `loaded` on mine members after a cross-tab My builds write (`aoe4-build-order.tsx:290`). A member that was version-saved and then left falls back to its open-time text.

## Coverage

- Files: I read every file in `git diff origin/main...HEAD` (15 files) and the `bbdb86f..HEAD` delta (2 files). Context: `build-input.tsx` (the run bar's flex layout), `use-set-runs.ts` (the member shape), `build-library.ts` (`LoadedVersion`, `namedEntry`) and `design/M14.md` (the member picker rows).
- Shipped-artifact hygiene: no ticket ids, factory pointers or PR numbers appear in the diff or in the commit messages.
- REPO.md Review checklist:
  - "Every diff": the build ran, and the page was loaded through its set flows.
  - "AoE4 build order":
    - no helper is copied in `lib`, and `cn` is used;
    - no Bootstrap `d-`/`flex-`/spacing utility sits on an element that has module CSS (`btn-group` is a component class, and `me-1` is on the svg);
    - widths 1200, 1280 and 1800 were checked, plus 390;
    - the 60% sticky share of 1200x800 and 1280x720 holds;
    - the editor column is unchanged.
  - The other sections do not apply.
- I ran no acceptance specs. The implementer's record says 18 passed in `aoe4-build-sets.spec.ts` at abe3678.

## Verdict
verdict: APPROVE
tip: abe36787967701c730109dc3da9ee8f06c30ce55
