# SGS-277: Keep the Search template through a reload

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M20
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3; its `Paths:` match every file this ticket touches, none is affected since no engine, data file or simulation code is edited)
- **Unverified assumptions**: `localStorage` in Chromium keeps a written value across `page.reload()` within one Playwright context, and a `setItem` in the page is visible to the next page load; the unit tests replace it with `fakeStorage` and `throwingStorage`, so the Playwright reload case is the only real exercise of it
- **LOC estimate**: 110 (new `search-template-storage.ts` about 40 lines; the panel's restore and debounced write about 50 lines; tests and docs excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: `design/M20.md` Contracts "Search" (Saved template) and Behavior rules "template"; `plans/M20-20261222.md` outline G and Q15; milestone criterion M20.5 (template survives reload) and M20.6

## Context

The Search view's form and template body live in React state only, so a reload loses a template the owner may have spent a long time on. This ticket stores the composed template text in `localStorage` and restores it when the Search view first opens, with the editor-seeded body kept as the fallback when nothing usable is stored.

## Scope

- New `components/apps/aoe4-build-order/search-template-storage.ts`, beside `my-sets-storage.ts` and `chart-layout.ts` (read `readChartLayout`/`writeChartLayout` for the storage-null, try/catch shape):
  - `readSearchTemplate(storage: Storage | null): string | null`: the stored text, or null when there is no storage, no entry, the value is not JSON, it is not an object holding `version: 1`, a string `text` and a string `savedAt`, or `getItem` throws. A different `version` reads as null.
  - `writeSearchTemplate(storage: Storage | null, text: string, nowIso: string): void`: stores `{ version: 1, text, savedAt: nowIso }` as JSON under the key `aoe4-build-order.search-template` (exported constant). It swallows a `setItem` that throws (quota, blocked storage).
  - The shape has 3 flat fields, so a hand check is allowed under the input-validation rule; the zod already in the repo (`REPO.md` `schemaLibrary`) may be used instead.
- `components/apps/aoe4-build-order/search-panel.tsx`, `SearchPanel` (the container; `SearchPanelView` and its props are unchanged):
  - Restore: the initial form and body come from `readSearchTemplate(browserStorage())` run through `importSearchDirectives(DEFAULT_SEARCH_FORM, text)` (both in `lib/aoe4-build-order/search/template-form.ts`); `browserStorage()` is in `browser-storage.ts`. The panel mounts only after the Search view is first opened, on the client. When nothing usable is stored (null), the form and body seed from the editor exactly as today (duration from the page duration, body from the editor text). `moveIssues` is not set from a restore: a `#search` line the form cannot read stays in the body and its issue shows at Run as today (plan Q15). The restore is lossy in exactly the ways `importSearchDirectives` already is, and this ticket does not change the form code to avoid them:
    - A half-filled hole row (a name with no values) is written as a `#search hole NAME` line that `readHoleLine` rejects, so it comes back as a body line, not a row.
    - A cleared scalar form field (budget, seed, duration, stall, score times, the float fields) is written as a bare `#search <word>` line that its reader rejects, so it comes back as a body line and the field shows its `DEFAULT_SEARCH_FORM` value. Both follow the Q15 rule: the line stays in the body, no issue shows until Run, and Run shows the issue at that body line.
    - Two hole rows with the same name come back as one row: `readHoleLine` replaces an earlier row of that name with the later one, so the later row's values and start survive and no body line is left.
    - A row with neither name nor values is not written, so it is absent after the reload.
    - A hole row with values but no name is written as `#search hole <values>`, and `readHoleLine` takes the first word of the values as the name. With one value word (`5..10`) no values are left, so the line is rejected and comes back as a body line, as for a half-filled row. With several value words (`4..24 step 2`) the row comes back with its first word as the name and the rest as the values, no body line and no issue. A name that holds a space has the same effect, since its words are read as name and values. The ticket records this as the code's behavior and does not change it.
  - Write: the text stored is `composeSearchTemplate(form, body).text`, written 500 ms after the last change to the form or body (a new change restarts the wait), with `new Date().toISOString()` as `nowIso`. A timer pending when the panel unmounts is cleared. Nothing is written for the state the panel mounted with: the first write follows the first change, so a panel that only seeded from the editor stores nothing and the next load still seeds from the then-current editor text.
  - `Copy build into the template` replaces the body as today; the debounced write then stores the new text. No change to that handler.
- Docs the change makes untrue (searched `docs/`, `README.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`, `page-help.tsx`, `CONTEXT.md`, `acceptance/`):
  - `docs/aoe4-build-order-ui.md`, the editor toggle paragraph (the sentence "the Search view's own form, template and run survive switching views but not a reload") and the "Searching from the page" intro paragraph (the sentence "Nothing in the Search view survives a reload"). Fix both against the code: the form and body now survive a reload, the run and its results still do not. That paragraph also states when the body seeds from the editor ("The first time the Search view is opened in a page load ..."); it must say that a stored template wins and the editor seeds only without one. Name the storage key, the 500 ms wait, that the stored text is the composed template, what does not come back as a form row or field (a half-filled hole row and a cleared scalar field come back as `#search` lines in the body, with their issue shown at Run and the cleared field at its default; two hole rows with one name come back as one row holding the later row's values; a row with neither name nor values is not kept; a row with values but no name, or a name holding a space, comes back with its first word as the name and the rest as the values, or as a `#search` body line when no value word is left), and that the store is one slot per browser and the last write wins across tabs.
  - `CONTEXT.md` Test layers note on reloads is about the editor text only and stays true; `docs/aoe4-build-order-search.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md` and `page-help.tsx` do not describe reload behavior, so they stay unchanged.
- Tests (unit and acceptance searched; no existing test asserts that the template is lost on reload, and existing Search specs start from a fresh browser context, so none is affected): a new `search-template-storage.test.ts` beside `my-sets-storage.test.ts`, using `fakeStorage`, `throwingStorage` and `recorded` from `storage-test-helpers.ts`; new cases in `acceptance/aoe4-page-search.spec.ts`, which also holds the existing "Enter in a form field" case to copy its page setup from.

**Out of scope:** saving the template with a named build or set (deferred), marks, hole uses and scores (other M20 tickets), restoring the run or its results, per-build template slots, cross-tab live sync of the template, flushing a pending write on page unload.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `readSearchTemplate` returns the text that `writeSearchTemplate` stored (round trip through a fake storage), and the stored value is JSON with `version` 1, the text and the `nowIso` given.
- [ ] (respec 1) `readSearchTemplate` returns null for each of: no entry, a value that is not JSON, JSON that is not an object (such as `null`, a number or an array), JSON with another `version`, JSON whose `text` is not a string, JSON whose `savedAt` is missing or not a string, a null storage, and a storage whose `getItem` throws. A test fails if a different version's text is returned, or if a record without a string `savedAt` is accepted.
- [ ] `writeSearchTemplate` does not throw when `setItem` throws, and with a null storage.
- [ ] After the Search view is first opened, filling two hole rows and the template body, waiting past 500 ms and reloading the page, then opening Search, shows the same two rows (name, values, start) and the same body text; changed form fields such as the budget come back too.
- [ ] (respec 1) A write waits for quiet: after a change, a second change within the 500 ms restarts the wait, so the stored text holds the second change and nothing is stored before the wait after the second change ends. The acceptance case reads the stored value from `localStorage` once past 500 ms and checks it holds the last typed body, not the first; it may drive time with Playwright's `page.clock` so the timing cannot flake.
- [ ] With no stored template, the first open of Search seeds the body from the editor text and the duration from the page duration, as before; and after opening Search with no edits and reloading with a different build selected, the body is that build's text (nothing was stored by the seeding alone). A test fails if the panel writes on mount.
- [ ] A stored value that is not a valid template record (corrupt JSON written into the key before load) leaves the panel seeded from the editor, with no error shown.
- [ ] (respec 1) A stored template holding a `#search hole NAME` line with no values comes back with that line in the body, and the row it came from is not in the form; no issue is shown until Run, and Run shows the issue at that body line. A cleared scalar field (for example the budget) follows the same rule after a reload: its bare `#search` line is in the body, the field shows its default, no issue shows until Run, and Run shows the issue at that line. Two hole rows with the same name come back as one row with the later row's values. A row with neither name nor values is absent after the reload. (respec 2) A hole row with several value words and no name comes back as one row named by its first word, holding the rest as values, with no body line and no issue; with a single value word it comes back as a body line; a hole name holding a space follows the same split. The stored text is the one `composeSearchTemplate(form, body).text` returns for the state at the time of the write.
- [ ] `Copy build into the template` followed by a wait past 500 ms and a reload restores the copied body.
- [ ] A browser whose `localStorage` throws on access still opens Search, seeded from the editor, and typing in the body raises no error (the unit case on `throwingStorage` covers the storage functions; the panel path uses `browserStorage()` returning null).
- [ ] Every doc statement listed in Scope that says the Search view's form or template does not survive a reload is gone, scoped to `docs/aoe4-build-order-ui.md`; the revised text states the key, the 500 ms wait, and what does not come back as a row or field: the half-filled hole row, the cleared scalar field, the duplicate-name hole rows and the empty row, and the nameless or multi-word-name row (review reads the doc against the code).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-22

- Underspecified: the restore's losses beyond the half-filled hole row (a cleared scalar field, two hole rows with one name), and the null cases of `readSearchTemplate` for non-object JSON and a missing or non-string `savedAt` (spec-gate report 2).
- Changed: Scope's restore bullet lists each loss `importSearchDirectives` causes and the rule each follows (the duplicate-name rows keep the later row and leave no body line, as `readHoleLine` does), the docs bullet and criteria 8 and 11 cover them, criterion 2 lists the extra null cases, criterion 5 allows `page.clock`, and the `template-form.ts` path is now given in full.
- Branch work: none yet; nothing on `sgs-277-search-template-storage` is invalidated.

## Re-spec 2 - 2026-12-23

- Underspecified: one more `importSearchDirectives` loss, the hole row with values but no name (and a name holding a space), which `readHoleLine` reads with a shifted name, or rejects when one value word remains (spec-gate report 4).
- Changed: Scope's loss list, the docs bullet and criteria 8 and 11 now cover it, stating the code's behavior for both the several-word and one-word cases.
- Branch work: none yet; nothing on `sgs-277-search-template-storage` is invalidated.

## Rework 1 - 2026-12-23 (review, text)
Source: reports/SGS-277-review-8.md; passed tips: none; bounced tip: 99d3312336092ec39b02fdaca8e95934ec00946e

### Required fixes
- [x] components/apps/aoe4-build-order/search-template-storage.ts:5 - (text) replace the comment line with exactly:
  `// A missing storage makes the parse throw, and a missing entry parses as null, whose destructuring throws; both read as null below.`
