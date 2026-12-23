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
  - Restore: the initial form and body come from `readSearchTemplate(browserStorage())` run through `importSearchDirectives(DEFAULT_SEARCH_FORM, text)` (both in `template-form.ts`); `browserStorage()` is in `browser-storage.ts`. The panel mounts only after the Search view is first opened, on the client. When nothing usable is stored (null), the form and body seed from the editor exactly as today (duration from the page duration, body from the editor text). `moveIssues` is not set from a restore: a `#search` line the form cannot read stays in the body and its issue shows at Run as today (plan Q15).
  - Write: the text stored is `composeSearchTemplate(form, body).text`, written 500 ms after the last change to the form or body (a new change restarts the wait), with `new Date().toISOString()` as `nowIso`. A timer pending when the panel unmounts is cleared. Nothing is written for the state the panel mounted with: the first write follows the first change, so a panel that only seeded from the editor stores nothing and the next load still seeds from the then-current editor text.
  - `Copy build into the template` replaces the body as today; the debounced write then stores the new text. No change to that handler.
- Docs the change makes untrue (searched `docs/`, `README.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`, `page-help.tsx`, `CONTEXT.md`, `acceptance/`):
  - `docs/aoe4-build-order-ui.md`, the editor toggle paragraph (the sentence "the Search view's own form, template and run survive switching views but not a reload") and the "Searching from the page" intro paragraph (the sentence "Nothing in the Search view survives a reload"). Fix both against the code: the form and body now survive a reload, the run and its results still do not. That paragraph also states when the body seeds from the editor ("The first time the Search view is opened in a page load ..."); it must say that a stored template wins and the editor seeds only without one. Name the storage key, the 500 ms wait, that the stored text is the composed template, that a half-filled hole row (a name with no values) comes back as a `#search` line in the body and a row with neither name nor values is not kept, and that the store is one slot per browser and the last write wins across tabs.
  - `CONTEXT.md` Test layers note on reloads is about the editor text only and stays true; `docs/aoe4-build-order-search.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md` and `page-help.tsx` do not describe reload behavior, so they stay unchanged.
- Tests (unit and acceptance searched; no existing test asserts that the template is lost on reload, and existing Search specs start from a fresh browser context, so none is affected): a new `search-template-storage.test.ts` beside `my-sets-storage.test.ts`, using `fakeStorage`, `throwingStorage` and `recorded` from `storage-test-helpers.ts`; new cases in `acceptance/aoe4-page-search.spec.ts`, which also holds the existing "Enter in a form field" case to copy its page setup from.

**Out of scope:** saving the template with a named build or set (deferred), marks, hole uses and scores (other M20 tickets), restoring the run or its results, per-build template slots, cross-tab live sync of the template, flushing a pending write on page unload.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `readSearchTemplate` returns the text that `writeSearchTemplate` stored (round trip through a fake storage), and the stored value is JSON with `version` 1, the text and the `nowIso` given.
- [ ] `readSearchTemplate` returns null for each of: no entry, a value that is not JSON, JSON with another `version`, JSON whose `text` is not a string, a null storage, and a storage whose `getItem` throws. A test fails if a different version's text is returned.
- [ ] `writeSearchTemplate` does not throw when `setItem` throws, and with a null storage.
- [ ] After the Search view is first opened, filling two hole rows and the template body, waiting past 500 ms and reloading the page, then opening Search, shows the same two rows (name, values, start) and the same body text; changed form fields such as the budget come back too.
- [ ] A write waits for quiet: after a change, a second change within the 500 ms restarts the wait, so the stored text holds the second change. The acceptance case reads the stored value from `localStorage` once past 500 ms and checks it holds the last typed body, not the first.
- [ ] With no stored template, the first open of Search seeds the body from the editor text and the duration from the page duration, as before; and after opening Search with no edits and reloading with a different build selected, the body is that build's text (nothing was stored by the seeding alone). A test fails if the panel writes on mount.
- [ ] A stored value that is not a valid template record (corrupt JSON written into the key before load) leaves the panel seeded from the editor, with no error shown.
- [ ] A stored template holding a `#search hole NAME` line with no values comes back with that line in the body, and the row it came from is not in the form; no issue is shown until Run, and Run shows the issue at that body line. A row with neither name nor values is absent after the reload. The stored text is the one `composeSearchTemplate(form, body).text` returns for the state at the time of the write.
- [ ] `Copy build into the template` followed by a wait past 500 ms and a reload restores the copied body.
- [ ] A browser whose `localStorage` throws on access still opens Search, seeded from the editor, and typing in the body raises no error (the unit case on `throwingStorage` covers the storage functions; the panel path uses `browserStorage()` returning null).
- [ ] Every doc statement listed in Scope that says the Search view's form or template does not survive a reload is gone, scoped to `docs/aoe4-build-order-ui.md`; the revised text states the key, the 500 ms wait and the half-filled-row rule (review reads the doc against the code).
- [ ] No INVARIANTS.md regressions

## Open questions

none
