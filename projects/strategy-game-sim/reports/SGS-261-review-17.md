# SGS-261 review (17)

Full review of `sgs-261-page-civ-picker` at `3a05acfc961cb93d2b1ef2374222d3120a99d41e` against `origin/main` (merge base `96f3221`), under the ticket as of Re-spec 3. Scratch `review-sgs-261-page-civ-picker`.

## Blocking findings

1. `docs/aoe4-build-order-ui.md:408` - contract (text) - The new civ select paragraph says "a text whose civ line is rejected (an unknown civ, a second civ line, or one after the start line) shows English". `textCiv` does not do that for a second civ line. `scanCivLines` (`lib/aoe4-build-order/parse-text.ts:308-327`) accepts the first well-formed, well-placed civ line and sets `scan.civ`. A later civ line only adds the problem "only one civ line is allowed" and leaves `scan.civ` as it was. So for the text `civ: abbasid\nciv: abbasid\nstart -> sheep`, `civSelectState` (`civ-select.tsx:391`) returns `abbasid` and the select shows Abbasid Dynasty, not English. A user who pastes a duplicate line reads the doc and expects English. Direction: replace the sentence "It lists each civ by name and shows the civ of the current text: English when the text has no accepted `civ:` line, so a text whose civ line is rejected (an unknown civ, a second civ line, or one after the start line) shows English, and the issue list reports that line as for any parse issue." with exactly: "It lists each civ by name and shows the civ of the current text: English when the text has no accepted `civ:` line, so a text whose only civ line is rejected (an unknown civ, or one after the start line) shows English. A second civ line is rejected too and does not change the select: it shows the first civ line's civ when that line is accepted, and English otherwise. The issue list reports each rejected line as for any parse issue." The replacement keeps every fact the old sentence states:
   - it lists each civ by name;
   - it shows the civ of the current text;
   - it shows English when no `civ:` line is accepted;
   - it names all three kinds of rejected line (an unknown civ, a second civ line, one after the start line);
   - the issue list reports a rejected line as for any parse issue.

   Only "a second civ line shows English" changes, since that is the defect. Checked against the code: first line `civ: french` or misplaced, then a second line, gives English, because the second line is rejected and nothing is accepted. First line `civ: abbasid`, then any second civ line, gives Abbasid.
2. `acceptance/aoe4-civ-select.spec.ts:44-52` - convention - The spec compares layout values (rects and a computed font size) from one `read()` call with no retry. The LESSONS.md `acceptance/**` entry says these comparisons are read in one `evaluate` *and* wrapped in `expect.poll` or `toPass()`. The `read` closure is already shaped for that but is called once. The exemplar wraps its layout comparisons in `toPass()` (`acceptance/aoe4-chart-views.spec.ts:75`, `:121`), and so does the sibling run-bar test in `acceptance/aoe4-split-scroll.spec.ts:115` onward (`read` under `expect.poll`). Why it matters: the rule exists because layout read once after load flaked and caused reworks (SGS-066, SGS-068, SGS-070, SGS-157, SGS-162). Direction: wrap the destructuring and every assertion in `await expect(async () => { const [civ, build, duration] = await read(); ... }).toPass()`, assertions unchanged.

## Acceptance criteria

1. `withCiv` table: **pass**. `civ-select.test.ts:12-24` has the required rows: add first, English removes, unchanged, comment and `#search` kept, misplaced, duplicate, rejected `civ: french`, glued left in place. Each row also checks `textCiv` unless it is the glued row. The record has breaks for append-last, first-only removal and writing `civ: english`.
2. `CivSelect` static render: **pass**. `civ-select.test.ts:44-55` renders once per `CIV_IDS` entry, checks the options against `CIV_NAMES` and the selected flag, and checks the disabled flag both ways.
3. `BuildInput` static render: **pass**. `build-input.test.ts:63-80` checks the order (Build, Civ, Duration), the shown civ, and the civ flag alone with `busy` false, with the Build select and Duration field enabled.
4. `civSelectState` table: **pass**. `civ-select.test.ts:36` covers english, abbasid, french and misplaced, plus a set-open-only row and a busy-only row.
5. `catalogForText` and `bestBuildOrder`: **pass**. `auto-run.test.ts:675-681` uses identity `toBe`. In `search-add-to-set.test.ts:64-73`, the single-catalog not-`ok` guard runs first.
6. Auto-run controller: **pass**. `auto-run.test.ts:684-702`:
   - a guard asserts the Abbasid text fails against English first;
   - the posted civ is `abbasid`;
   - `flush` on the same controller posts `['english', 'abbasid']`;
   - the french text keeps the `unknown civ` issue and fails on `house-of-wisdom` against English.
7. Set runs, mixed civs: **pass**. `use-set-runs.test.ts:254-263`: the single-catalog guard reads `failed`, the mixed set posts one civ per member and both end `ok`. Existing cache, abort and failure tests are unchanged apart from the `catalogs` argument.
8. Page-safe catalogs: **pass**. `civ-catalog.test.ts:29-33` checks the JSON round trip with `toStrictEqual`, that the civs differ, and one shared `dataPatch`. I ran `npx tsc --noEmit` (clean) and `npx next build` (succeeds, `/apps/aoe4-build-order` SSG).
9. Page wiring: **pass**, by reading `pages/apps/aoe4-build-order.tsx`:
   - `civState` from `civSelectState` (`:218`) is passed to `BuildInput` (`:664-666`), and a change calls `editText(withCiv(text, civ))`;
   - the active catalog is `catalogForText(catalogs, text)` (`:217`);
   - the stamps use `catalogForText` on the text they concern (`:454`, `:467`, `:582`), and the set stamps use the active catalog (`:525`, `:607`);
   - the search best goes through `bestBuildOrder` (`:566`);
   - no `catalog` variable or prop is left; the only remaining `catalog` is `StepTable`'s own prop name (`:709`).
10. Full-size Civ select: **pass** on the inspection and the implementer's run and mutation record. Civ and Build are both 18 px and 42.5 px tall at every width I loaded. Each label's bottom equals its control's top (gap 0). Nothing in the bar is clipped or overlapping. Blocking finding 2 is about how the spec reads the layout, not what it checks.
11. Run-bar acceptance specs: **pass** on the implementer's record (I run no acceptance specs). The run of four files gave 45 passed and 1 failed (`aoe4-split-scroll.spec.ts:88`) before the re-baseline and passed after it; the other four files gave 146 passed. The re-baseline (`aoe4-split-scroll.spec.ts:94`) adds one setup line that scrolls the first chart into view, which Scope allows. The assertion at `:97-109` is unchanged. No spec was deleted or skipped.
12. Docs: **pass** on what the criterion lists:
    - the run bar and Tab order mention the Civ select (`:12`, `:13`);
    - it is disabled while a set is open or a load runs (`:410`);
    - a civ change rewrites the `civ:` line and keeps the steps (`:410`);
    - sets may mix civs (`:436`);
    - "the English catalog" and "the English data's choices" are gone (`:43`, `:96`);
    - the docs quote no count or time.

    Separately, the sentence in finding 1 is contradicted by the code.
13. English results and existing assertions unchanged: **pass**. The pre-existing tests edited are `auto-run.test.ts` and `use-set-runs.test.ts` (they now pass the per-civ catalogs, as the Scope rule allows), `civ-catalog.test.ts` (an added `describe`), and `aoe4-split-scroll.spec.ts:94` (a setup line, under the Scope "Acceptance specs that measure the run bar" rule). No assertion changed.
14. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. The catalogs come from `civCatalog(civ)` over the data files, and the diff adds no numeric literal to simulation code.
- A2 (resources never negative): holds. The diff changes no simulation or payment code.
- A3 (deterministic): holds. Catalog choice is a pure function of the text (`catalogForText`), with no randomness or clock.
- S1 to S3: the diff touches no site-wide paths, no app imports from another app, and adds no new numeric input.

## spec-checklist

- Contracts: `catalogForText`, `bestBuildOrder`, `civSelectState`, `withCiv`, `CivSelect` and `catalogs` match the ticket's names. The CONTEXT.md Key surfaces it touches (`bestBuildName`, `addToSetPlan`, `textToBuildOrder`) are unchanged.
- Scope: nothing from Out of scope is implemented (no `aoe4-civ.spec.ts`, `buildOrderFrom`, routes or OpenAPI), nothing under `golang/`, and no open question is answered with an invented constant.
- Naming: fine.
- A1 to A3: hold, as above.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty. Nothing to reconcile.

## Lint

`npx tsc --noEmit && npm run lint:dup` at the tip: clean, 0 clones.

## Mutation record

- `mutation-items.sh check --skip-hash` over implementer reports 5, 7, 10 and 16: no output (exit 0). Without `--skip-hash`, against report 16 alone: also clean, so the hash `a86097a7840e3934` at `3a05acf` is current.
- No `--skip-item` was given. Acceptance-test report 9 named the four tests it had written in `acceptance/aoe4-civ-select.spec.ts`, but none of them is left. Re-spec 3 made the file the implementer's, and the implementer rewrote it to the single full-size test, with item and claim rows in report 16.
- The claim rows for `aoe4-civ-select.spec.ts:13`, "full size like the Build select" (`:39`, `:40`) and "every run bar label sits directly above its own control" (`:42` to `:45`), each name an assertion that checks the claim.
- I checked the carried unit rows against the unchanged lines.

## UI inspection

- Served the task checkout with `npx next dev -p 3893` and ran `inspect.cjs`. I loaded the page at 375x812, 1200x800, 1280x800, 1280x720 and 1800x900, in two states: the default English text, and the text after choosing Abbasid Dynasty in the Civ select.
- Overflow (clipped boxes in the run bar): none in any state.
- Sibling overlap among run-bar fields: none.
- Mid-word wraps in run-bar text: none.
- Computed styles: Civ and Build selects are both 18px with padding `6.75px 40.5px 6.75px 13.5px`, 42.5 px tall, in every state. The Civ label's bottom equals the select's top (gap 0), as for the Build label.
- Choosing Abbasid writes `civ: abbasid` as line 1, keeps every step, marks the build `(edited)`, and flags the English-only `abbey-of-kings` line. The status reads `invalid`, as the ticket expects for ids the new civ lacks.
- Run bar height:
  - 275.4 px at 1200 and 1280 px, the accepted second row: 34% of 1200x800 and 38% of 1280x720, which leaves at least 62%;
  - 214.9 px at 1800.
- Sideways scroll only at 375, the below-minimum width.
- I read the screenshots at 1280x800 with Abbasid, 1800 English, 1200 English and 375 English. Nothing is visibly wrong.
- Server stopped; port 3893 is free.

## Non-blocking notes

- `civ-select.test.ts:23`: `if (!glued) expect(textCiv(out)).toBe(civ)` has no item row. `mutation-items.sh` does not list it because of the `if` prefix. Since `:22` already pins `out` to the expected literal, only a change to `textCiv` can fail it. The criterion requires the check, so I leave it; a row for a `textCiv` break would close the record.
- `civ-select.tsx:397`: `withCiv` re-joins and re-tokenizes the whole text once for each civ line it removes. Pasted text is small, so this is fine. Exporting `lineKind` and using one `filter` would be simpler, but that touches `parse-text.ts`, which is not this ticket's.
- Ticket Scope says "a text with a bad, misplaced or duplicate civ line shows English". That is wrong for a duplicate after an accepted first line, for the same reason as finding 1. Criterion 4 has no duplicate row, so the code is unaffected. Noted for the ticket's next edit.

## Coverage

- Reviewed: every file in `git diff origin/main...HEAD` (16 files), including `docs/aoe4-build-order-ui.md`.
- Also read:
  - `lib/aoe4-build-order/parse-text.ts` (`scanCivLines`, `textCiv`, `firstCivLine`);
  - the page's `editText`;
  - `workbench.module.css` (`.runField`);
  - `acceptance/helpers.ts` (`openPage`, `readLayout`);
  - the exemplar `acceptance/aoe4-chart-views.spec.ts`;
  - `aoe4-split-scroll.spec.ts:88-130`;
  - acceptance-test report 9 and implementer reports 5, 7 and 16.
- Ran:
  - lint (`tsc` and `lint:dup`);
  - `npx vitest run components/apps/aoe4-build-order lib/aoe4-build-order/civ-catalog.test.ts` (53 files, 1502 tests passed);
  - `npx next build`;
  - `mutation-items.sh` (listing and check);
  - the UI inspection.
- REPO.md Review checklist:
  - Every diff: build run and page loaded through the civ-change flow.
  - AoE4 build order: screenshots at 1200, 1280 and 1800, plus 375 for the below-minimum width. Sticky-bar shares are as above. The select's `form-select` mixes no Bootstrap `d-*`, `flex-*` or spacing utility with module CSS, and no template-literal classNames. No helper or constant is copied from another `lib/aoe4-build-order/` module.
  - Shared code and golang: not touched.
- No `REVIEW.md` at the repo root. LSP not available.
- Not reviewed in the browser: the set-open disabled state, which needs a set fixture. The unit tests at `civ-select.test.ts:36` and `build-input.test.ts:75-80` cover it.
- Not run: acceptance specs (acceptance-test's stage).

## Required fixes

- [ ] docs/aoe4-build-order-ui.md:408 - (text) Replace "It lists each civ by name and shows the civ of the current text: English when the text has no accepted `civ:` line, so a text whose civ line is rejected (an unknown civ, a second civ line, or one after the start line) shows English, and the issue list reports that line as for any parse issue." with exactly: "It lists each civ by name and shows the civ of the current text: English when the text has no accepted `civ:` line, so a text whose only civ line is rejected (an unknown civ, or one after the start line) shows English. A second civ line is rejected too and does not change the select: it shows the first civ line's civ when that line is accepted, and English otherwise. The issue list reports each rejected line as for any parse issue."
- [ ] acceptance/aoe4-civ-select.spec.ts:44 - Wrap the `read()` call and every assertion after it (`:44-52`) in `await expect(async () => { const [civ, build, duration] = await read(); ... }).toPass()`, as `acceptance/aoe4-chart-views.spec.ts:75` does, with the assertions unchanged (LESSONS.md `acceptance/**`: layout comparisons go under `expect.poll` or `toPass()`).

## Verdict
verdict: REQUEST_CHANGES
tip: 3a05acfc961cb93d2b1ef2374222d3120a99d41e
text-only: no
