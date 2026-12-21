# SGS-261 review (19)

Full review of `sgs-261-page-civ-picker` at `e238161019aeff8c5f3fe3ec79aed251cb7ee3da` against `origin/main`, under the ticket as of Re-spec 3 with Rework 3 applied. Scratch `review-sgs-261-page-civ-picker`. My previous review (17) bounced tip `3a05acf`. The delta `3a05acf..e238161` touches only `acceptance/aoe4-civ-select.spec.ts` and `docs/aoe4-build-order-ui.md`. I reviewed the whole branch again anyway, as the caller asked.

## Rework 3 required fixes

1. `docs/aoe4-build-order-ui.md:408`: **landed verbatim**. The paragraph now reads exactly as the replacement text. Every fact the old text stated survives:
   - it lists each civ by name;
   - it shows the civ of the current text;
   - it shows English when no `civ:` line is accepted;
   - it names all three kinds of rejected line (an unknown civ, a second civ line, one after the start line);
   - the issue list reports a rejected line as for any parse issue.

   I checked the text against `scanCivLines` (`lib/aoe4-build-order/parse-text.ts:308-327`). `sawCivLine` is set for every civ line, accepted or not, so every later civ line is rejected. `scan.civ` changes only when a line is accepted. So with an accepted first line the select shows that line's civ, and otherwise it shows English. The sentence is true.
2. `acceptance/aoe4-civ-select.spec.ts:38-48`: **landed**. The `read()` call and every assertion sit inside `await expect(async () => { ... }).toPass()`. The assertions at `:40-46` match the old `:45-52` token for token, and nothing else in the file changed.

## Blocking findings

None.

## Acceptance criteria

1. `withCiv` table: **pass**. `civ-select.test.ts:12-24` has the rows the criterion asks for:
   - add first; English removes; unchanged;
   - comment and `#search` lines kept;
   - misplaced, duplicate and rejected `civ: french` lines;
   - a glued line left in place.

   Each row checks `textCiv` unless it is the glued row. The record has breaks for append-last, first-only removal and writing `civ: english`.
2. `CivSelect` static render: **pass**. `civ-select.test.ts:44-55` renders once per `CIV_IDS` entry, checks the options and the selected flag against `CIV_NAMES`, and checks the disabled flag both ways.
3. `BuildInput` static render: **pass**. `build-input.test.ts:63-80` checks:
   - the order: Build, Civ, Duration;
   - the civ shown;
   - the civ disabled flag with `busy` false, with the Build select and the duration field still enabled.
4. `civSelectState` table: **pass**. `civ-select.test.ts:36` covers english, abbasid, french and misplaced texts, plus a set-open-only row and a busy-only row.
5. `catalogForText` and `bestBuildOrder`: **pass**. `auto-run.test.ts:675-681` checks identity with `toBe`. In `search-add-to-set.test.ts:64-73`, the single-catalog not-`ok` guard runs first.
6. Auto-run controller: **pass**. `auto-run.test.ts:684-702`:
   - a guard first asserts that the Abbasid text fails against English;
   - the posted civ is `abbasid`;
   - `flush` on the same controller posts `['english', 'abbasid']`;
   - the french text keeps the `unknown civ` issue.
7. Set runs, mixed civs: **pass**. In `use-set-runs.test.ts:254-263`, the single-catalog guard reads `failed`, the mixed set posts one civ per member, and both members end `ok`. The existing tests changed only to pass the `catalogs` argument.
8. Page-safe catalogs: **pass**. `civ-catalog.test.ts:29-33` checks:
   - the JSON round trip with `toStrictEqual`;
   - that the two civs differ;
   - one shared `dataPatch`.

   I ran `npx tsc --noEmit`, which is clean. `npx next build` succeeds, with `/apps/aoe4-build-order` as SSG.
9. Page wiring: **pass**, from reading `pages/apps/aoe4-build-order.tsx`:
   - `civSelectState` (`:218`) feeds `BuildInput` (`:664-666`), and a change calls `editText(withCiv(text, civ))`;
   - the active catalog is `catalogForText(catalogs, text)` (`:217`);
   - the stamps use the catalog of the text they concern (`:454`, `:467`, `:582`), and the set stamps use the active catalog (`:525`, `:607`);
   - the search best goes through `bestBuildOrder` (`:566`);
   - no `catalog` variable or prop is left; the only remaining `catalog` is `StepTable`'s own prop name.
10. Full-size Civ select: **pass**, on the inspection and on the implementer's run and mutation record:
    - Civ and Build are both 18px and 42.5 px tall at every width I loaded;
    - the gap between the Civ label and its select is 0;
    - nothing in the bar is clipped or overlapping;
    - the spec now reads the layout under `toPass()`.
11. Run-bar acceptance specs: **pass**, on the implementer's earlier record (review runs no acceptance specs). The `aoe4-split-scroll.spec.ts:94` re-baseline is one setup line that scrolls the first chart into view. The assertion is unchanged, and no spec was deleted or skipped.
12. Docs: **pass**:
    - the run bar and the Tab order mention the Civ select (`:12`, `:13`);
    - the select is disabled while a set is open or a load runs (`:410`);
    - a civ change rewrites the `civ:` line and keeps the steps (`:410`);
    - sets may mix civs (`:436`);
    - "the English catalog" and "the English data's choices" are gone (`:43`, `:96`);
    - the docs quote no count or time that this ticket adds;
    - the `:408` sentence is now true (above).
13. English results and existing assertions unchanged: **pass**. The pre-existing tests edited are:
    - `auto-run.test.ts` and `use-set-runs.test.ts`, which now pass the per-civ catalogs, as the Scope rule allows;
    - `civ-catalog.test.ts`, which gains a `describe`;
    - `aoe4-split-scroll.spec.ts:94`, a setup line under the run-bar rule.

    No assertion changed. `aoe4-civ-select.spec.ts` is new in this ticket.
14. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1: holds. Catalogs come from `civCatalog(civ)` over the versioned data, and the diff adds no game-number literal.
- A2: holds. The diff changes no simulation or payment code.
- A3: holds. Catalog choice is a pure function of the text, with no randomness or clock.
- S1 to S3: the diff touches no site-wide path and imports nothing across apps. It adds no numeric input.

## spec-checklist

- Contracts: `catalogForText`, `bestBuildOrder`, `civSelectState`, `withCiv`, `CivSelect` and `catalogs` match the ticket and design names. The CONTEXT.md Key surfaces are unchanged.
- Scope: nothing in Out of scope is implemented (no `aoe4-civ.spec.ts`, `buildOrderFrom`, route or OpenAPI change), there is nothing under `golang/`, and no open question is answered with an invented constant.
- Naming: fine.
- A1 to A3: hold.

## Lint

`npx tsc --noEmit && npm run lint:dup` at the tip: clean, with 0 clones in both jscpd configs.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so there is nothing to reconcile.

## Mutation record

- `mutation-items.sh check --skip-hash` over implementer reports 5, 7, 10, 16 and 18 printed nothing (exit 0). I used `--skip-hash` because acceptance-test report 9 exists.
- No `--skip-item` was needed: none of the tests report 9 wrote is left.
- Without `--skip-hash`, against report 18 alone, it printed no stale-hash line, so the hash `51fccc23c4f84acd` at `e238161` is current. It listed the unit items as missing only because report 18 carries those rows from report 16 by reference.
- Report 18 re-ran every row of the changed spec at the new lines `:38-46`.
- The claim rows for `:13` hold:
  - "full size like the Build select" fails at `:40` and `:41`;
  - "every run bar label sits directly above its own control" fails at `:43` to `:46`.
- The unit rows from report 16 were run against code that has not changed since.

## UI inspection

- I served the task checkout with `npx next dev -p 3917` and ran `inspect.cjs`. It loaded the page at 375x812, 1200x800, 1280x800 and 1800x800, each with the default English text, then after choosing Abbasid Dynasty, then after choosing English again.
- Overflow in the run bar: none.
- Sibling overlap among run-bar fields: none.
- Mid-word wraps in the Civ field: none.
- Computed styles: Civ and Build are both 18px and 42.5 px tall in every state, and the Civ label meets its select with a gap of 0.
- Choosing Abbasid writes `civ: abbasid` as line 1, marks the build `(edited)`, and keeps the steps. Choosing English again removes the line (line 1 goes back to `start -> gold`).
- Run bar height:
  - 275 px, 34% of the viewport, at 375, 1200 and 1280 px;
  - 215 px at 1800 px.
- Sideways scroll appears only at 375, the below-minimum width.
- I read the screenshots for 1280 with Abbasid and 1800 with English. Nothing is visibly wrong.
- The server was stopped, and port 3917 is free.

## Non-blocking notes

- `civ-select.test.ts:23`: `if (!glued) expect(textCiv(out)).toBe(civ)` has no item row, since `mutation-items.sh` skips it because of the `if` prefix. The line is required by the criterion, and only a `textCiv` change can fail it. This is carried over from review 17.
- `civ-select.tsx:343`: `withCiv` re-tokenizes the whole text once for each civ line it removes. Pasted texts are small, so this is fine.
- Ticket Scope says "a text with a bad, misplaced or duplicate civ line shows English". That is wrong when a duplicate follows an accepted first line. The code and the doc are right; the ticket text should be fixed at its next edit.

## Coverage

- Reviewed: all 16 files in `git diff origin/main...HEAD`, and the delta `3a05acf..e238161`.
- Also read:
  - `lib/aoe4-build-order/parse-text.ts:290-345`;
  - the reports: implementer 18, review 17, and the ticket's Rework 3;
  - LESSONS.md, INVARIANTS.md, spec-checklist.md, CONTEXT.md and PROJECT.md.
- Ran:
  - lint;
  - `npx next build`;
  - `npx vitest run components/apps/aoe4-build-order lib/aoe4-build-order/civ-catalog.test.ts` (53 files, 1502 tests passed);
  - `mutation-items.sh`;
  - the UI inspection.
- REPO.md Review checklist:
  - Every diff: the build ran, and I loaded the page through the civ-change flow.
  - AoE4 build order:
    - screenshots at 1200, 1280 and 1800 px, plus 375 px;
    - the sticky bar leaves at least 60% of the viewport;
    - no Bootstrap utilities mixed with module CSS on one element;
    - no helper copied from another module.
  - Shared code, golang: not touched.
- No `REVIEW.md` exists, and LSP is not available.
- Not exercised in the browser: the set-open disabled state, which needs a set fixture. The unit tests at `civ-select.test.ts:36` and `build-input.test.ts:75-80` cover it.
- Not run: acceptance specs, which are acceptance-test's stage.

## Verdict
verdict: APPROVE
tip: e238161019aeff8c5f3fe3ec79aed251cb7ee3da
