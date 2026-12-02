# SGS-225 review 10

- Ticket: SGS-225 (Feature, risk high, Re-spec 2), branch `sgs-225-open-build-set`, tip bbdb86fda30f30ff44f67fe4c15df400d8679844.
- Base: `origin/main` (not stacked). This is a full review of the branch. It also checks review 6's blocking findings 1-3 against the new tip. Review 6 reviewed ada0ea8.
- Scratch: `worktrees/review-sgs-225-open-build-set`, removed after this report.

## Blocking findings

1. `components/apps/aoe4-build-order/workbench.module.css:139` - correctness - `.memberPicker { flex: 1 1 18rem }` lets the picker share the select's row whenever the select is narrow. That happens when no option label is long, which is the usual case. The picker then gets only the space left on that row: 380 px at 1200 and 1280, 406 px at 1800. Each button is capped at a third of that (127-135 px), so a name of about 10 characters or more is cut at every supported width. Evidence: a set of `Fast castle`, a missing member and `Feudal rush` (screenshots `r10/missing-1200-open.png` and `r10/missing-1800-open.png`). The labels read `1. Fast c…`, `2. unavai…`, `3. Feuda…` at 1200 px and `1. Fast cas…`, `2. unavail…`, `3. Feudal …` at 1800 px. The name spans measure clientWidth 62 against scrollWidth 74/80/82 at 1200 and 1280, and 70 against the same at 1800. The run bar is only 233 px tall (29% of 1200x800) at 1200 px and 172 px at 1800 px, so there is room. Three consequences:
   - In practice this is the fixed-width clip at every viewport that `design/M14.md` ("given up: ... a fixed-width clip at every viewport") and Re-spec 2 rejected.
   - The disabled member does not visibly read `unavailable` (ticket Scope `set-member-picker.tsx`).
   - The new specs miss it. Every set in the `member labels` describe includes a 100-character member, which widens the select and pushes the picker onto its own 649 px row.

   Direction:
   - **CSS change.** Give the picker a larger flex basis, so it moves to its own row (or pushes the controls after it to the next row) instead of being squeezed. I checked `flex: 1 1 32rem` by injecting it in the inspection. Short set: names 74/74, 80/80, 82/82, uncut; bar 265 px (33.2% at 1200x800, 36.8% at 1280x720). Long and mixed sets: the same as the tip (bar 265 px, picker 649 px, names cut only where they overflow). `flex: 1 1 40rem` pushed the bar to the 40% cap (320 of 800) and `flex: 1 1 auto` to 318-320 px, so avoid both.
   - **New spec.** Add a test to the `member labels` describe in `acceptance/aoe4-build-sets.spec.ts`. At `MIN_SUPPORTED_VIEWPORT`, open a set built with `createNamedFixture` for `Fast castle` and `Feudal rush` around `MISSING_ID` (`createSetAs(request, [a.id, MISSING_ID, b.id], client)`). Use no long member, so the select stays narrow. Assert in one `expect.poll` over `readPicker` that every member's `cut` is `false` and `barShare` is `true`.
   - **Break it fails on.** Restoring `workbench.module.css:139` to `flex: 1 1 18rem`. Precondition: with the select this narrow, the picker sits on the select's row at 380 px. `cut` for member 1 is `true` at the tip (62 < 74) and `false` after the fix (74 = 74).

## Review 6 findings

1. Unavailable member "draws nothing": fixed. `aoe4-build-sets.spec.ts:154` asserts `m2:population` has count 0 after :153 has seen the `m3` line. The implementer's row breaks `set-open.ts:96` (draws at every position), and :154 fails.
2. Template choice "one run with bare keys": fixed. The test is renamed to "...the template's run drawn with bare keys..." and :212 asserts the bare `population` line. The picker check comes first (:211, break `setOpenSet(null)` removed). :212 has its own break (`set-open.ts:86` with no set returns no runs), where :211 passes and :212 fails.
3. Duplicated fixture writes: fixed. `createNamedFixture` and `createSetAs` are in `acceptance/helpers.ts:469-479`, `createSetFixture` is built on them, and the spec's local `createNamed`/`postSet` are gone.

## Acceptance criteria

1. `initialBuildQuery`/`nextBuildQuery`: pass. `build-query.ts:19-20,35-36`. Rows `build-query.test.ts:15-19,33-37`, each with a failing break.
2. `entryKey.set`, group order, set labels, `setEntry`/`mySetEntries`: pass. `build-library.ts:27,36,77-83,133`; `build-library.test.ts:65,70,98,102,287`.
3. Member in My builds is `mine`, else `shared`: pass. `set-open.ts:28`; `set-open.test.ts:84`.
4. Parallel loads, position order, first loaded member active: pass. `set-open.ts:37-44`; `set-open.test.ts:67,77`.
5. 404 gives not-found, other failures give failed, all members failed gives failed, one loaded member opens: pass. `set-open.ts:36,44`; `set-open.test.ts:100,112`.
6. Abort before the set reply: pass. `set-open.ts:35`; `set-open.test.ts:119`.
7. (respec 1) Abort while member replies are held: pass. `set-open.ts:37-38`; `set-open.test.ts:130`.
8. (respec 1) Browser abort on leaving, with no console error: pass. `aoe4-build-sets.spec.ts:381,404`.
9. `useSetRuns` members use the loaded text and exclude the active member: pass. `set-open.ts:54-68`; `set-open.test.ts:152,160,167`.
10. (respec 1) Run-list function over the three shown-result cases: pass. `set-open.ts:84-99`; `set-open.test.ts:180,187,198,210,216`.
11. `SetMemberPicker` static render: pass. `set-member-picker.test.ts:34,48,52`.
12. (respec 2) Static render: `title` and `aria-label` hold the full label for a `SAVED_NAME_MAX_CHARS` name: pass. `set-member-picker.tsx:42-43`; `set-member-picker.test.ts:42`. Breaks: title sliced to 40 characters, `aria-label` removed.
13. (respec 2) Browser long labels at 1200/1800 px: pass as written. `aoe4-build-sets.spec.ts:341,362`, and the inspection agrees for the long and mixed sets. Finding 1 is a case these tests do not reach.
14. `?s=` in a fresh context: pass. `aoe4-build-sets.spec.ts:106`.
15. My sets label, open from the select, discard confirm: pass. `aoe4-build-sets.spec.ts:124`.
16. Member switch with discard, no re-run of a member that stays, URL kept: pass. `aoe4-build-sets.spec.ts:181`.
17. Unavailable member disabled and drawing no line; 404 and all-failed sets: pass. `aoe4-build-sets.spec.ts:144,161,169`. See finding 1 for how the `unavailable` label renders.
18. Closing by a non-set choice; Save copy closes the set; Save version keeps `?s=`: pass. `aoe4-build-sets.spec.ts:204,216,261`.
19. (respec 1) Held Save copy after a text change keeps the set: pass. `aoe4-build-sets.spec.ts:228`.
20. (respec 1) Save version reply after a switch updates the left member: pass. `aoe4-build-sets.spec.ts:272`; `aoe4-build-order.tsx:427-432` with `currentMember`.
21. `storage` event re-reads Build sets and keeps the open set: pass. `aoe4-build-sets.spec.ts:292`.
22. Two-run chart smoke: pass. `aoe4-build-sets-compare.spec.ts:34,41,47,55`.
23. `createSetFixture`: pass. `acceptance/helpers.ts:482-488`, used by both specs.
24. Run bar within its share at 1200 px with the picker: pass. `barShare` is part of the 1200 px poll (`aoe4-build-sets.spec.ts:336,354`). The inspection measured 265 of 800 px (33.2%), 298 px (37.2%) when edited, and 265 of 720 px (36.8%).
25. Typecheck and `lint:dup`: pass (I ran them).
26. (respec 2) Docs: pass. I checked each Doc claim in `SGS-225-implementer-9.md` against the cited code, and each holds. "For `n` or `b`" is in place, and the long-label paragraph matches the CSS. Precedence and URL sentences match `build-query.ts`. No sentence still says only three groups, only `n`/`b`, or that every save moves to `?n=`.
27. No INVARIANTS.md regressions: pass.

## Invariants touched

- A1: holds. No game number added; the new CSS values are layout.
- A2: holds. No spend path touched.
- A3: holds. No simulation-path change. `useSetRuns` and the auto-run post the same request shapes.
- S1-S3: not touched (no shared site code, no new app, no new numeric input).

## Linter and build

- `npx tsc --noEmit && npm run lint:dup`: 0 type errors, jscpd 0 clones. There is no ESLint config (REPO.md Tooling gaps).
- `npm test`: 106 files passed, 1 skipped (the pre-existing live blob test). 3453 tests passed, 15 skipped.
- `npx next build`: compiled; `/apps/aoe4-build-order` is SSG.

## Mutation record

- `mutation-items.sh <task checkout> origin/main` gives `at bbdb86fda30f30ff44f67fe4c15df400d8679844 ebaf6c1aa6709423`. That equals the hash in `SGS-225-implementer-9.md`. No acceptance-test report exists, so the comparison applies.
- Every printed item has a row in implementer-9's table. Each failing `file:line` is the item's own line, or that test's own assertion (through a helper for `AS:93`, `AC:30`).
- The multi-line poll items the script does not print (AS:349-361, 370-376) are covered by rows for each field.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`, so there are no bot findings.

## UI inspection

I served the task checkout with `next dev` on port 3977, with `BUILDS_LOCAL_DIR` pointing at my scratch dir, then stopped it (`serve.sh status 3977`: stopped). Script: `/tmp/claude-1000/review-SGS-225/r10/inspect.cjs`; output and screenshots are in the same dir.

Through the API I created three sets:
- long: three 100-character names;
- mixed: `Ab`, `Fast castle into knights`, and a 100-character name;
- missing: `Fast castle`, a missing id, `Feudal rush`.

Each set was loaded by `?s=` at 390, 1200, 1280 (x720) and 1800 px, in these states: open, member 1 hovered, switched to another member, and edited (at 1200).

- Clipped content:
  - Long set: every name is cut (151 of ~776 px at 1200/1280, 211 at 1800), each with `text-overflow: ellipsis`, as specified.
  - Mixed set: `Ab` is never cut. `Fast castle into knights` is cut at 1200/1280 (151/161) and shown in full at 1800 (161/161). The long name is cut.
  - Missing set: every name is cut at every width (finding 1).
- Prefixes and button widths: no prefix is cut, and no button is wider than a third of the picker.
- Sibling overlap in the run bar: none. Words broken mid-word: none. Sideways document overflow: none at 1200 and above (390 scrolls sideways by design).
- States:
  - Pressed buttons: `rgb(108,117,125)` background with white text. Unpressed: transparent with grey text. The pressed state follows the switch.
  - The unavailable button is disabled at opacity 0.65.
  - Edited: the select reads `<set> (shared) (edited)`.
  - Hover changes nothing visible apart from the browser title.
- Run bar height:
  - Long and mixed sets: 265 px (33.2% of 800, 36.8% of 720), and 298 px when edited at 1200.
  - Missing set: 233 px at 1200/1280 and 172 px at 1800.
- Fix check (`r10/try-fix.cjs`, style injected, nothing written to the checkout): `flex: 1 1 32rem` clears finding 1 and leaves the long and mixed layouts unchanged (numbers in finding 1).

## Non-blocking notes

- `set-member-picker.tsx:20`: no test reads the swatch's `data-testid="set-member-swatch"` and `data-dash` any more (the implementer noted this too). Drop them unless a later spec needs them.
- `acceptance/helpers.ts:475-479` `createSetAs` posts to `BUILD_SETS_PATH` itself, while `postBuildSet` (:446) exists. The reason is that `postBuildSet` takes no client header. One helper with an optional client would keep a single set POST.
- Carried over: `withRereadMyBuilds` resets `loaded` on mine members after a cross-tab My builds write, so a member saved with Save a new version and then left falls back to its open-time text (`aoe4-build-order.tsx:290`). This is an edge case.
- The run bar's row layout depends on the select's widest option: a long member name widens the select to a full row and moves the picker to the next one. This is how the select already behaved; the picker fix in finding 1 should be checked with both kinds of set.

## Coverage

- I read every file in `git diff origin/main...HEAD` (15 files) and re-read the `ada0ea8..HEAD` delta (6 files) line by line.
- For context I read `build-input.tsx` (the run bar's flex layout), `acceptance/helpers.ts` (set and named helpers) and `design/M14.md` (the member picker rows).
- REPO.md Review checklist:
  - "Every diff": build run, and the page loaded through its flows.
  - "AoE4 build order": no helper copied into `lib`; `cn` used; no Bootstrap `d-`/`flex-`/spacing utility on an element that has module CSS (`me-1` is on the svg, which has none); widths 1200/1280/1800, plus 390 for the below-minimum layout; the 60% share of 1200x800 and 1280x720 holds.
  - The other sections do not apply.
- I ran no acceptance specs. The implementer's record says 21 passed at bbdb86f.

## Required fixes

- [ ] components/apps/aoe4-build-order/workbench.module.css:139 - Give `.memberPicker` a flex basis that keeps it off a narrow share of the select's row. `flex: 1 1 32rem` was checked: names of 11 characters show in full at 1200/1280/1800, and the bar stays at 265 px for long, mixed and short sets. Add a `member labels` test in `acceptance/aoe4-build-sets.spec.ts` at `MIN_SUPPORTED_VIEWPORT`. It uses a set built from `createNamedFixture` for `Fast castle` and `Feudal rush` around `MISSING_ID` (no long member). It asserts in one `expect.poll` over `readPicker` that every member's `cut` is `false` and `barShare` is `true`. It fails at `flex: 1 1 18rem`: member 1's name span measures 62/74 (cut) there and 74/74 after the fix.

## Verdict
verdict: REQUEST_CHANGES
tip: bbdb86fda30f30ff44f67fe4c15df400d8679844
text-only: no
