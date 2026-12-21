# SGS-261 review 8

- Ticket: SGS-261 (civ select; page catalog by the text's civ, per member in sets), Feature, risk standard
- Branch `sgs-261-page-civ-picker`, tip `42f6001b5f6c3da5a0012f27e65d2eceb09e9437`, base `origin/main`. This is a full review: this gate bounced tip `84f7972f` in review 6, and the rework was not text-only.
- Scratch: `worktrees/review-sgs-261-page-civ-picker`, removed after this report.

## Review 6 required fixes

All four landed as dictated (`git diff 84f7972f..HEAD`). The rework touches nothing else.

1. `pages/apps/aoe4-build-order.tsx:217`: the local is now `activeCatalog`, and its uses at `:253`, `:254`, `:525`, `:607`, `:687`, `:709` and `:754` are renamed. `grep -nw catalog` on the page now finds only the `catalog={activeCatalog}` prop of `StepTable`, which is that component's own prop name. No `catalog` variable or `PageProps` field is left.
2. `use-set-runs.test.ts:255-257`: the guard now runs a single-catalog controller (`setup({ ...catalogs, abbasid: catalogs.english })`) and asserts `{ 2: { status: 'failed', result: null } }`. `setup`'s `perCiv` parameter is now used. The unused `textToBuildOrder` import is gone. The break is recorded in implementer-7 (`:257`, `civ-catalog.ts:11` loading Abbasid data for every civ).
3. `docs/aoe4-build-order-ui.md:410`: the replacement sentence matches the dictated text exactly. It keeps every fact: disabled while a set is open, disabled in every state that disables the Build select, and a set being open alone disables only the Civ select.
4. `docs/aoe4-build-order-ui.md:412`: the replacement sentence matches the dictated text exactly. It keeps every fact: saved builds, links, named builds and sets keep the civ, and the text carries a `civ:` line for a civ other than English.

## Blocking findings

None.

## Acceptance criteria

1. `withCiv` table: pass. `civ-select.test.ts:11-25` covers every row the criterion names, and checks `textCiv` on every row without a glued line. Implementer-5 records the append, first-only and `civ: english` breaks.
2. `CivSelect` static render: pass. `civ-select.test.ts:44-55` checks the `Civ` label, the testid, the `CIV_IDS` options with `CIV_NAMES` text and the selected option for each civ, and the disabled state both on and off.
3. `BuildInput` static render: pass. `build-input.test.ts:63-81` checks the order build < civ < duration, the civ passed in (`abbasid`, not the default), and that the civ flag disables the civ select alone, with Build and Duration enabled.
4. `civSelectState` table: pass. `civ-select.test.ts:28-40` has a set-open-only row and a busy-only row, and the french and misplaced rows give `english`.
5. `catalogForText` and `bestBuildOrder`: pass. `auto-run.test.ts:675-682` checks catalog identity with `toBe`. `search-add-to-set.test.ts:64-74` asserts the guard (`abbasid` mapped to the English catalog gives not `ok`) before the `ok` case.
6. Auto-run controller per civ: pass. `auto-run.test.ts:684-703` covers:
   - the Abbasid-only text posting `abbasid`, after the English-catalog guard;
   - `flush` on one controller posting `['english','abbasid']`;
   - `civ: french` falling back to English, with the parser's civ issue and the `house-of-wisdom` issue.
7. Set runs with mixed civs: pass. `use-set-runs.test.ts:254-263` first asserts that a single-catalog controller ends the Abbasid member `failed`. It then asserts `['english','abbasid']` requests and both members `ok`. The existing cache, abort and failure tests are unchanged.
8. Catalogs are page-safe: pass. `civ-catalog.test.ts:28-36` checks the round trip, that the civs differ, and the shared `dataPatch`. I ran `npx tsc --noEmit` here: clean. I ran `npx next build`: it succeeds and `/apps/aoe4-build-order` prerenders as SSG (`●`).
9. Page wiring: pass. `civSelectState({ text, busy, setOpen: openSet !== null })` feeds `BuildInput` (`:218`, `:664-666`), and `onCivChange` calls `editText(withCiv(text, civ))`. Every catalog use goes through `catalogForText`:
   - the active catalog (`:217`), used for annotations, `StepTable`, `OlderPatchNotice`, `DataPatchLine` and the two `openSet` stamps;
   - `recordCreated` and `recordUpdated` stamps, from `input.text`;
   - the `addSearchBest` stamp, from `bestText`.

   Add to set converts through `bestBuildOrder` (`:566`). No `catalog` variable or prop is left.
10. Run-bar acceptance specs pass unchanged: unverified. Review runs no acceptance specs; that run is acceptance-test's. No spec file is in the diff (`git diff --stat` lists none under `acceptance/`). The UI inspection below shows no overflow or overlap in the run bar, and the bar takes 275 px of 720 (38%) at 1280x720.
11. English results and existing tests unchanged: pass. The pre-existing test edits are only the catalog plumbing in `auto-run.test.ts` (`setup`) and `use-set-runs.test.ts` (`setup`, `Probe`), which the Scope rule allows. No pre-existing assertion changed. The other test files only gain new `describe` blocks.
12. Review-checked docs: pass. `docs/aoe4-build-order-ui.md`:
    - names the Civ select, its place in the run bar and the Tab order;
    - says it is disabled while a set is open or a load runs;
    - says a civ change rewrites the `civ:` line and keeps the steps;
    - says sets may mix civs, with each member on its own catalog.

    The "English catalog" and "English data's choices" phrases are gone, and the doc quotes no count or time. I checked each changed sentence against the code. `busy` is `initialLoadInFlight || choosing || setSaving || adding` (`:216`). The Build select and Duration take `busy` alone (`build-input.tsx:96`, `:127`). Saves post `conversion.order`, and `linkEntry`/`namedEntry` format with `formatBuildOrderText`.
13. No INVARIANTS.md regressions: pass (see below).

## Invariants

- A1 (game numbers from versioned data): holds. No literal is added; the catalogs come from `civCatalog` (`loadGameData(civ)`).
- A2 (resources never negative): holds. No engine change.
- A3 (deterministic timings): holds. Conversion is a pure function of the text and the catalogs, with no randomness or clock.
- S1 (apps independent; spec-checklist `pages/apps/**`): holds. New imports stay inside `components/apps/aoe4-build-order` and `lib/aoe4-build-order`.
- S2 and S3: not affected (no new page, no new numeric input).

Spec-checklist: Contracts (`CivSelect`, `PageProps.catalogs` match design/M18.md Modules and Page), Scope (nothing out of scope, no `golang/`), Naming (no mode-specific or dead names), A1-A3: all hold.

## Mutation record

I ran `mutation-items.sh check` over `origin/main` with `SGS-261-implementer-5.md` and `SGS-261-implementer-7.md`. It printed nothing and exited 0, so every item has a row and the hash is current. No acceptance-test report of this ticket exists, so I passed no `--skip-hash` and no `--skip-item`.

Reading the record:
- Each failing line is the item's own assertion.
- The claim rows cover the name claims. For example, `use-set-runs.test.ts:254` "runs each member on its own civ" fails at `:260`, and "ends both ok" fails at `:263`.
- The rows that implementer-7 carried over from report 5 are for test files and code that `84f7972..HEAD` did not change. The rework changed only the page, which no unit test imports, so those breaks still stand.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`, so no bot ran.

## Lint

`npx tsc --noEmit && npm run lint:dup` is clean: no type errors, 0 clones.

## UI inspection

I served the task checkout (tip `42f6001`, clean status) with `npx next dev` on port 3878 and loaded `/apps/aoe4-build-order` at 1200x800, 1280x720, 1800x800 and 375x844. At each size I checked the English text, then chose Abbasid, then went back to English.

- Clipped overflow in the run bar: none at any size or state.
- Overlapping run-bar children: none.
- Text wrapping inside a word: none. The `Civ` label is on one line, and "Abbasid Dynasty" fits the 190 px select.
- Layout: the civ select sits between Build and Duration on one row (left 480 / Build 57 / Duration 688 at 1200).
- Run bar height: 275 px at 1200 and 1280 (34% of 800, 38% of 720), and 215 px at 1800.
- Sideways scroll: only at 375, which the doc's below-1200 rule requires.
- States: choosing Abbasid made the first line `civ: abbasid`, the Build select read `ENG 1TC (edited)`, and the select read "Abbasid Dynasty". Going back to English removed the line, and the Build select read `ENG 1TC` again.
- Screenshots read: `w1200-english.png` and `w1280-abbasid.png`. Nothing was flagged.
- Not inspected: the disabled state with a set open, which needs a stored set fixture. The static renders cover it here, and the M18 browser-spec ticket covers it in the browser.
- Server stopped (port 3878 free).

## Non-blocking notes

- `civ-select.tsx:12`: the `for` loop re-joins and re-scans the whole text once per `civ:` line. It is correct, and `lineKind` is not exported. Fine as is.
- `ABBASID_ONLY` and the two-civ `catalogs` record are repeated once per file in `auto-run.test.ts`, `use-set-runs.test.ts` and `search-add-to-set.test.ts`. There is no package test-helper module for them; this is not blocking.
- `civ-select.tsx:26`: the Build select and the duration field carry `aria-busy` while `busy`; the civ select does not. The ticket does not ask for it.
- `lib/aoe4-build-order/README.md:33` still says `civCatalog` is "reused by the route handlers", but the page's `getStaticProps` now calls it too. The sentence is not false, and the file is outside the ticket's doc list.

## Coverage

- Reviewed: all 14 files in the diff, meaning:
  - code: the page, `auto-run.ts`, `use-auto-run.ts`, `use-set-runs.ts`, `search-add-to-set.ts`, `civ-select.tsx`, `build-input.tsx`;
  - tests: the six test files;
  - docs: `docs/aoe4-build-order-ui.md`.

  Also read against them: `parse-text.ts` (`textCiv`, `firstCivLine`, `textLineTokens`, `lineKind`), `design/M18.md` Page contract and behavior rows, `ARCHITECTURE.md`, `page-help.tsx` and `lib/aoe4-build-order/README.md`.
- Ran: lint, `npx next build`, and the unit tests for `components/apps/aoe4-build-order` and `civ-catalog.test.ts` (53 files, 1502 passed). I also ran the UI inspection above.
- REPO.md Review checklist:
  - Every diff: done (build, page loaded, user flow of the civ change).
  - AoE4 build order: done. No helper is copied, screenshots were taken at 1200, 1280 and 1800 (375 for below-minimum), and the sticky bar leaves more than 60% of 1200x800 and 1280x720. The new element mixes no Bootstrap utilities with module CSS, and no classNames are built with template literals.
  - Shared code: not touched.
- No REVIEW.md at the repo root. LESSONS.md's single entry is `acceptance/**`, which the diff does not touch.
- Not run: acceptance specs (acceptance-test's stage).

## Verdict
verdict: APPROVE
tip: 42f6001b5f6c3da5a0012f27e65d2eceb09e9437
