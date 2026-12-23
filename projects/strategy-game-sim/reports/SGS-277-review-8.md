# SGS-277 review 8

- Ticket: SGS-277 (Keep the Search template through a reload), Feature, risk standard
- Branch: `sgs-277-search-template-storage`, tip `99d3312336092ec39b02fdaca8e95934ec00946e`, one commit on `origin/main` (d758cfe)
- Diff reviewed: `git diff origin/main...HEAD` (full review), in scratch `worktrees/review-sgs-277-search-template-storage`

## Blocking findings

1. `components/apps/aoe4-build-order/search-template-storage.ts:5` - contract (text) - the added comment reads "A missing entry or storage parses as undefined, which throws and reads as null below." That is wrong for a missing entry. `Storage.getItem` returns `null` for a missing key (and so does `fakeStorage`, `storage-test-helpers.ts:4`), and `JSON.parse(null)` returns `null` without throwing. Probe in the scratch under Node 24: `JSON.parse(null)` gave `null`, and `JSON.parse(undefined)` threw `"undefined" is not valid JSON`. A missing entry reaches the `catch` only because destructuring `null` on line 7 throws a TypeError. Only a missing storage (`raw` is `undefined`) makes the parse itself throw. A reader who trusts the comment and adds a default (for example `?? '{}'`) or a guard on `undefined` alone would break the null path for a missing entry. Direction: replace the comment line with the exact text below. Facts it keeps: a missing entry and a missing storage both throw, and both read as null in the `catch`. The fact it corrects: a missing entry "parses as undefined".
   `// A missing storage makes the parse throw, and a missing entry parses as null, whose destructuring throws; both read as null below.`

## Acceptance criteria

1. Round trip and stored shape: **pass**. `search-template-storage.test.ts:10` checks the key, the JSON `{ version: 1, text, savedAt: AT }` and the read-back text. Breaks S5, S6, S7, S8 and S14 are recorded.
2. (respec 1) Null cases: **pass**. The tables at `search-template-storage.test.ts:39` and `:47` cover no entry, null storage, a throwing `getItem`, not JSON, JSON `null`, another version, a missing version, a non-string or missing `text`, and a missing or non-string `savedAt`. S1 (any version accepted) and S3 (`savedAt` unchecked) are the rejected alternatives the criterion names, and both fail line 57. Number and array JSON are not rows of their own. The code returns null for them through the destructure, and no break of this code could fail such a row, so leaving them out is fine.
3. No throw on a throwing `setItem` or a null storage: **pass** (`:25`, `:29`; S9, S10).
4. Two rows, body and budget come back after a reload: **pass** (`acceptance/aoe4-page-search.spec.ts:716`; A13, A14, A15, A16, A6). The spec run is in implementer report 7: 36 passed.
5. (respec 1) Restarted wait: **pass** (`:736` under `page.clock`). It checks null at 300 ms after the second change, then the second body and not the first at 550 ms. A2 (timer never cleared) is the rejected alternative and fails `:742`.
6. Editor seed with nothing stored, and no write on mount: **pass**. `search-panel.test.ts:249` covers the body and page-duration seed and the invalid-duration default. `acceptance:752` (stores nothing) and `:760` (reload with another build seeds from that build) both fail under A4 (guard removed, so the mount state is written).
7. Corrupt stored value leaves the editor seed with no error: **pass** (`acceptance:771`; A9, A20).
8. (respec 1, 2) Lossy restore cases: **pass**. The unit table at `search-panel.test.ts:273` and the case at `:286` cover them, and `acceptance:779` and `:795` show the body lines, rows, budget default, no issue before Run, and Run issues at body lines 1 and 2. Breaks T1 to T6, A20, A21, A22 and A26 are recorded. The stored text is `composeSearchTemplate(form, body).text` (`search-panel.tsx:451`; A10, A12).
9. Copy build into the template survives a reload: **pass** (`acceptance:807`; A7 reproduces the equal-to-seed bug the implementer fixed, and A23 and A16 are recorded).
10. Throwing `localStorage`: **pass** (`acceptance:824`; A8 writes through `window.localStorage` and `runFor` rethrows; A18).
11. Docs: **pass** apart from the code comment above, which is not in `docs/`. I read each changed sentence of `docs/aoe4-build-order-ui.md` against `search-panel.tsx`, `search-template-storage.ts` and `template-form.ts` (`formLayout`, `readHoleLine`, the `oneToken`, stall and float readers). The key, the 500 ms wait, the composed text, "stored template wins", no write for a seed-only panel, each loss (a name with no values, a cleared budget, seed, duration, stall, score or float field, a duplicate name keeping the later values and start, an empty row dropped, a nameless or spaced name split at the first word or kept as a body line when no value word is left), run state not kept, and one slot with the last write winning are all true. Both "does not survive a reload" statements are gone.
12. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- A1 (game numbers from data files): holds. No engine, data or simulation file changes. The 500 ms is a UI debounce the ticket and design name.
- A2 (resources never negative): holds. No spend path is touched.
- A3 (same inputs give the same timings): holds. `new Date().toISOString()` (`search-panel.tsx:451`) only stamps the stored `savedAt`, which nothing reads back (`readSearchTemplate` checks only that it is a string). The search worker gets the template text exactly as before.
- S1 to S3: no matching paths. The new imports stay within `components/apps/aoe4-build-order/` and `lib/aoe4-build-order/`.

## Contract

- Names match design M20 Contracts "Saved template": the key `aoe4-build-order.search-template`, the record `{ version: 1; text; savedAt }`, `readSearchTemplate(storage): string | null`, `writeSearchTemplate(storage, text, nowIso): void`, and the restore through `importSearchDirectives(DEFAULT_SEARCH_FORM, text)`. Modules table row: `search-template-storage.ts` is used by `SearchPanel`. Behavior rules "template" (change, mount, half-filled rows, Copy build, two tabs) all hold.
- Scope: no item from the Out of scope sections is implemented (no flush on unload, no per-build slot, no cross-tab sync, run not restored). Nothing touches `golang/`. No open question is answered with an invented constant.
- Pre-existing tests: none edited. Only an import line and a new describe were added to `search-panel.test.ts`, and the spec gained an import and a new describe.
- Mutation record: `mutation-items.sh check <task checkout> origin/main SGS-277-implementer-7.md` printed nothing and exited 0. No `--skip-hash`: no acceptance-test report exists for this ticket. Reading the rows, each claim row's failing line is an assertion on that claim, and the breaks are working implementations of the rejected alternatives.
- Hand-validated record: 3 flat fields, under the threshold. The ticket allows it.

## Linter

`npx tsc --noEmit && npm run lint:dup` in the scratch, after `link-node-modules.sh .`: clean, 0 clones. `npx next build` succeeded. The two touched unit files passed: 47 tests.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran and there is nothing to reconcile.

## Conventions

- Compared `search-template-storage.ts` with `chart-layout.ts:38-49` (`readChartLayout` and `writeChartLayout`). The null-storage `?.`, try/catch and swallowed `setItem` shape matches. The test file follows `my-sets-storage.test.ts` (`it.each` label tables, `fakeStorage` and `throwingStorage` imports).
- The acceptance describe uses `openPage`, `answerDialogs`, `storedEntries` and `byId` from the spec and `acceptance/helpers.ts`. It makes no layout reads, so the LESSONS.md rule does not apply.

## Non-blocking notes

- `search-template-storage.ts:6-8`: the sibling `chart-layout.ts:39-45` guards with `if (raw)` and validates with a zod schema (`z.literal(1)`), while this file casts with `raw as string` and leans on the throw. The ticket allows the hand check. The zod form would match the nearest sibling and would drop the comment entirely.
- `search-panel.test.ts:267`: `roundTrip` takes a `budget` parameter that no caller passes. It is dead and could be removed.
- `acceptance/aoe4-page-search.spec.ts:832-835` repeats the body of `openPausedSearch` (`:681`) inline. It could call `openPausedSearch(page)` after the `addInitScript`. `:727-729` also repeats `reloadToSearch`.
- Doc: the loss list says "the cleared field shows its default value". That is true, but clearing one float field (or the score times) also resets its sibling float fields (or the score category), because the whole `#search float` (or `#search score`) line goes to the body. The doc's general "loses the rest as `Move #search lines to the form` does" covers this. An owner may want it said outright.
- `ARCHITECTURE.md:35` ("AoE4 page search" row) does not list `search-template-storage.ts`. The ticket scoped ARCHITECTURE.md out, so this is a follow-up for the docs scanner, not a defect here.

## Coverage

- Files reviewed: `components/apps/aoe4-build-order/search-template-storage.ts`, `search-template-storage.test.ts`, `search-panel.tsx`, `search-panel.test.ts`, `acceptance/aoe4-page-search.spec.ts` (new describe and imports), and `docs/aoe4-build-order-ui.md`. Read for context: `chart-layout.ts`, `browser-storage.ts`, `storage-test-helpers.ts`, `my-sets-storage.ts`, `lib/aoe4-build-order/search/template-form.ts`, and the `SearchPanel` mount in `pages/apps/aoe4-build-order.tsx:723-735`. The panel mounts once, on first open, and stays mounted but hidden, so the unmount-clears-the-timer path runs only on page teardown.
- Write effect (`search-panel.tsx:448-453`): the `seen` guard returns only when neither `form` nor `body` changed identity. That happens only on the mount run, including StrictMode's mount re-run, so no pending timer is dropped by an early return. Every change clears the earlier timer through the cleanup.
- UI inspection: not run. The diff changes no markup, style or layout. `SearchPanelView` and its props are unchanged, and only the initial state and a storage effect differ. Also, in this sandbox each Bash call has its own network, so a server started with `serve.sh` in one call cannot be reached from the next. The visible behavior (restored rows, body and budget) is asserted in the implementer-run spec. REPO.md "Every diff" asks for a dev load. I replaced it with `next build` and the recorded spec run, for the same reason.
- No acceptance, browser or end-to-end tests were run, per the review rules.
- REPO.md Review checklist: "Every diff" and "AoE4 build order" applied. No helper, constant or tolerance was copied from another module (`browserStorage`, `importSearchDirectives`, `composeSearchTemplate` and `formatMinSec` are imported). No `d-*` utilities or template-literal classNames were added.

## Required fixes

- [ ] components/apps/aoe4-build-order/search-template-storage.ts:5 - (text) replace the comment line with exactly:
  `// A missing storage makes the parse throw, and a missing entry parses as null, whose destructuring throws; both read as null below.`

## Verdict

verdict: REQUEST_CHANGES
tip: 99d3312336092ec39b02fdaca8e95934ec00946e
text-only: yes
