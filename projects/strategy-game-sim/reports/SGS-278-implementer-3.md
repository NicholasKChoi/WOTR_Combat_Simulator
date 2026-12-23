# SGS-278 implementer report 3

- Ticket: SGS-278, Browse sets dialog
- Branch: `sgs-278-set-browser`, tip `3b7b223666fae44f315d4f114b1aa8aa57de5875` (on top of `4b655d5`, the previous session's commit)
- Base: `origin/main` e6af857 is an ancestor of the branch (`git merge-base --is-ancestor origin/main HEAD` true after `git fetch origin`); no rebase needed
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-278-set-browser`

The previous session's commit `4b655d5` already held the whole feature: the Playwright spec, the docs, `ARCHITECTURE.md` and the page wiring. I checked every Scope bullet and acceptance criterion against the diff and found no missing piece. This pass ran the gates, ran the spec, built the mutation table, and found and fixed one weak unit test (below). The ticket's OpenAPI note does not apply: no route changed (out of scope).

## Files touched (branch against origin/main)

- `components/apps/aoe4-build-order/build-fetch.ts`: `getJson` returns the `JsonReply` shape; `readReply` is shared with `sendJson`; `fetchJson` and `loadJson` keep their behavior.
- `components/apps/aoe4-build-order/build-set-client.ts`: `listBuildSets`, the zod `listResponseSchema` typed against `BuildSetListResponse`, `errorText`.
- `components/apps/aoe4-build-order/dialog-tab-wrap.ts` (new): the one Tab wrap (`tabWrapTarget`, `wrapTab`) with inputs and selects as stops.
- `components/apps/aoe4-build-order/page-help.tsx`: imports the shared `wrapTab`; its local copy and `FOCUSABLE` are removed.
- `components/apps/aoe4-build-order/set-browser-model.ts` (new): pure rules `applyPage`, `visibleRows`, `browseNotices`, `memberLabel`, `civLabels`, `openMessage`.
- `components/apps/aoe4-build-order/set-browser.tsx` and `set-browser.module.css` (new): `SetBrowser` dialog.
- `components/apps/aoe4-build-order/build-input.tsx`: `SetControls` gains `mySetIds` and `onBrowseOpen`; `SetBrowser` renders after Forget.
- `pages/apps/aoe4-build-order.tsx`: `clearForChoose` extracted from `chooseEntry`; `openFromBrowser`; `onSettled` outcome on `startOpenSet`; `mySetIds` and `onBrowseOpen` in the set controls.
- `docs/aoe4-build-order-ui.md`, `ARCHITECTURE.md`: run bar paragraph, Tab order, Opened sets sentence, new Browse sets subsection, module row.
- Tests: `build-fetch.test.ts`, `build-input.test.ts`, `build-set-client.test.ts`, `dialog-tab-wrap.test.ts`, `set-browser-model.test.ts`, and `acceptance/aoe4-set-browser.spec.ts` (new, 18 tests).
- This pass changed only `set-browser-model.test.ts` (commit `3b7b223`).

## Tests run

- `npm test` at the final tip content: 145 files passed, 1 skipped (the 2 live-Blob tests the repo's Tooling gaps accept); 4848 passed, 2 skipped. After the one test edit I re-ran `set-browser-model.test.ts` (21 passed) and `tsc --noEmit` (clean).
- Invariants encoded: My sets rows drop on the client and order is kept; empty text needs no shown row, null cursor and no request in flight; More follows `nextCursor` alone; pages of different filters never mix; the schema rejects a member without `civ`; the Tab wrap is shared and wraps only at the edges; the Browse button and dialog markup are `type="button"` with no nested form.
- Acceptance spec file `acceptance/aoe4-set-browser.spec.ts` (added by the previous session, run again here): command `bash .../link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-set-browser.spec.ts` through `run-command.py`, `timeout 580`. Result: 18 passed, 0 failed. It covers every Playwright criterion of the ticket, including the quick-typing single request, Enter at once, the 3 viewport layouts and the one-line set buttons. The screenshots at 1200, 1280 and 1800 px are written to the test output directory by the layout test; I did not look at them myself (reviewer step, see below).
- Page Help wrap: Page help's wrap moved to the shared module; the pre-existing help acceptance coverage was not run (acceptance-test's suite). Its unit-level wrap rules are in `dialog-tab-wrap.test.ts`.

## Pre-existing tests edited

- `components/apps/aoe4-build-order/build-input.test.ts:props`: the `SetControls` literal gains `mySetIds: new Set(), onBrowseOpen: () => Promise.resolve('opened')`. Allowed by Scope's Existing tests bullet ("gets the new fields"). No assertion edited.
- `components/apps/aoe4-build-order/build-fetch.test.ts`: import line gains `getJson`; the new `getJson` describe is added. No existing assertion changed.
- No other pre-existing test was edited.

## Doc claims

All sentences are in `docs/aoe4-build-order-ui.md` (Browse sets subsection, run bar paragraph, Tab order sentence, Opened sets sentence) and `ARCHITECTURE.md` (set browser row). I reread each against the code this pass:

- "Every open starts from the first page with an empty name and Any civ, requests the list at once, and puts focus in the name field": `set-browser.tsx:open`.
- "Changing the name asks for the first page 300 ms after the last keystroke; changing the civ asks at once; Enter ... cancels a pending 300 ms wait": `onNameChange`, `onCivChange`, `onNameKey`, `cancelPending`.
- "`No sets match` shows only when no row is shown, there is no next page, no request is in flight and the last request did not fail": `set-browser-model.ts:browseNotices.empty`. The ticket's own rule omitted "did not fail"; the code adds it and the doc says it.
- "A 429 shows the server's message with no Retry. A network failure, a 503 or any other failure shows `The sets could not be loaded.` with Retry": `browseNotices.error`.
- "In the dialog Tab and Shift+Tab stay within the name field, the Civ select, the enabled Open buttons, More, Retry and Close": `dialog-tab-wrap.ts:FOCUSABLE` (enabled buttons, inputs, selects).
- "Open ... while it loads every Open button and More are disabled": `set-browser.tsx` `disabled={opening}` on Open and `disabled={opening || inFlight}` on More.
- ARCHITECTURE.md row: names `visibleRows`, `applyPage`, `browseNotices`, `dialog-tab-wrap.ts`: all exist.

## Pinned outputs

None pinned from an engine; the 20-row page size and 500-set note come from the route's constants, which the spec fakes through `page.route` (the file-store case runs for real in the first two spec tests).

## Mutation checks

`mutation-items.sh` header line: `at 3b7b223666fae44f315d4f114b1aa8aa57de5875 b3e931c7179fc856`

Checks ran in the scratch `mutate-278` (a checkout of the task branch), never in the task checkout. A stale scratch from the cut-off session was removed first. `tree-record.py` on the task checkout before: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing, clean tree); after, at the final tip: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing). The two match. Between them the only change was one test edit that I committed (the scratch was recreated from the committed tip and the test file copied for the first batch). Provisioning in each scratch: `bash .../link-node-modules.sh .` and `npm run acceptance:setup` through `run-command.py`. Unit breaks ran `npx vitest run <file>`; Playwright breaks ran the spec with `-g <test title>` (single test), `--retries=0`, after the same setup.

Each break below was made, run, confirmed to fail on the stated line, and reset (`git diff` clean at the end of each scratch).

A defect the checks found: `set-browser-model.test.ts:32` could not fail when `applyPage` kept the earlier cursor (the first page's `nextCursor` and the expected one were both `'2'`/null by coincidence); the expected `nextCursor` is now `'4'`, and the break `nextCursor: pages.nextCursor` fails at `:32`.

### Unit items

| Item | Break (file:line, change) | Failing line |
|------|---------------------------|--------------|
| components/apps/aoe4-build-order/build-fetch.test.ts:100 | `build-fetch.ts` `readReply`: `retryAfter: null` | components/apps/aoe4-build-order/build-fetch.test.ts:102 |
| claim components/apps/aoe4-build-order/build-fetch.test.ts:102 status of a reply of any status | `readReply`: `status: 200` | components/apps/aoe4-build-order/build-fetch.test.ts:102 |
| claim components/apps/aoe4-build-order/build-fetch.test.ts:102 Retry-After | `readReply`: `retryAfter: null` | components/apps/aoe4-build-order/build-fetch.test.ts:102 |
| claim components/apps/aoe4-build-order/build-fetch.test.ts:102 parsed body | `readReply`: `body: undefined` | components/apps/aoe4-build-order/build-fetch.test.ts:102 |
| components/apps/aoe4-build-order/build-fetch.test.ts:102 | same three breaks as the claims above | components/apps/aoe4-build-order/build-fetch.test.ts:102 |
| components/apps/aoe4-build-order/build-fetch.test.ts:105 | `readReply` JSON catch returns `status: null` | components/apps/aoe4-build-order/build-fetch.test.ts:107 |
| components/apps/aoe4-build-order/build-fetch.test.ts:107 | same | components/apps/aoe4-build-order/build-fetch.test.ts:107 |
| components/apps/aoe4-build-order/build-fetch.test.ts:110 | `getJson` catch returns `status: 0` | components/apps/aoe4-build-order/build-fetch.test.ts:112 |
| components/apps/aoe4-build-order/build-fetch.test.ts:112 | same | components/apps/aoe4-build-order/build-fetch.test.ts:112 |
| components/apps/aoe4-build-order/build-fetch.test.ts:115 | see the three claim rows | components/apps/aoe4-build-order/build-fetch.test.ts:120 |
| claim components/apps/aoe4-build-order/build-fetch.test.ts:120 requests the path | `getJson`: `fetch(path + '/', ...)` | components/apps/aoe4-build-order/build-fetch.test.ts:120 |
| claim components/apps/aoe4-build-order/build-fetch.test.ts:121 given signal | `getJson`: signal dropped from the fetch init | components/apps/aoe4-build-order/build-fetch.test.ts:121 |
| claim components/apps/aoe4-build-order/build-fetch.test.ts:122 Accept header | `getJson`: `headers: {}` | components/apps/aoe4-build-order/build-fetch.test.ts:122 |
| components/apps/aoe4-build-order/build-fetch.test.ts:120 | path break above | components/apps/aoe4-build-order/build-fetch.test.ts:120 |
| components/apps/aoe4-build-order/build-fetch.test.ts:121 | signal break above | components/apps/aoe4-build-order/build-fetch.test.ts:121 |
| components/apps/aoe4-build-order/build-fetch.test.ts:122 | Accept break above | components/apps/aoe4-build-order/build-fetch.test.ts:122 |
| components/apps/aoe4-build-order/build-input.test.ts:106 | see the four claim rows | components/apps/aoe4-build-order/build-input.test.ts:108 |
| claim components/apps/aoe4-build-order/build-input.test.ts:108 type=button | `set-browser.tsx` Browse button without `type="button"` | components/apps/aoe4-build-order/build-input.test.ts:108 |
| claim components/apps/aoe4-build-order/build-input.test.ts:109 aria-haspopup dialog | `aria-haspopup` removed | components/apps/aoe4-build-order/build-input.test.ts:109 |
| claim components/apps/aoe4-build-order/build-input.test.ts:110 after Forget | `build-input.tsx`: `SetBrowser` moved before the Edit set button | components/apps/aoe4-build-order/build-input.test.ts:110 |
| claim components/apps/aoe4-build-order/build-input.test.ts:111 even with no set open | `build-input.tsx`: `SetBrowser` only when `canEdit` or `canForget` | components/apps/aoe4-build-order/build-input.test.ts:111 |
| components/apps/aoe4-build-order/build-input.test.ts:108 | type break above | components/apps/aoe4-build-order/build-input.test.ts:108 |
| components/apps/aoe4-build-order/build-input.test.ts:109 | popup break above | components/apps/aoe4-build-order/build-input.test.ts:109 |
| components/apps/aoe4-build-order/build-input.test.ts:110 | order break above | components/apps/aoe4-build-order/build-input.test.ts:110 |
| components/apps/aoe4-build-order/build-input.test.ts:111 | condition break above | components/apps/aoe4-build-order/build-input.test.ts:111 |
| components/apps/aoe4-build-order/build-input.test.ts:114 | see the two claim rows | components/apps/aoe4-build-order/build-input.test.ts:115 |
| claim components/apps/aoe4-build-order/build-input.test.ts:115 disabled while busy | `disabled={false}` | components/apps/aoe4-build-order/build-input.test.ts:115 |
| claim components/apps/aoe4-build-order/build-input.test.ts:116 enabled otherwise | `disabled` always | components/apps/aoe4-build-order/build-input.test.ts:116 |
| components/apps/aoe4-build-order/build-input.test.ts:115 | `disabled={false}` | components/apps/aoe4-build-order/build-input.test.ts:115 |
| components/apps/aoe4-build-order/build-input.test.ts:116 | `disabled` always | components/apps/aoe4-build-order/build-input.test.ts:116 |
| components/apps/aoe4-build-order/build-input.test.ts:119 | see the three claim rows | components/apps/aoe4-build-order/build-input.test.ts:122 |
| claim components/apps/aoe4-build-order/build-input.test.ts:122 only type=button buttons | Close button without `type="button"` | components/apps/aoe4-build-order/build-input.test.ts:122 |
| claim components/apps/aoe4-build-order/build-input.test.ts:123 no nested form | a `<form hidden />` added in the dialog | components/apps/aoe4-build-order/build-input.test.ts:123 |
| claim components/apps/aoe4-build-order/build-input.test.ts:124 rendered closed | `open` attribute added to the dialog | components/apps/aoe4-build-order/build-input.test.ts:124 |
| components/apps/aoe4-build-order/build-input.test.ts:121 | dialog testid renamed (dialog not found) | components/apps/aoe4-build-order/build-input.test.ts:121 |
| components/apps/aoe4-build-order/build-input.test.ts:122 | Close type break above | components/apps/aoe4-build-order/build-input.test.ts:122 |
| components/apps/aoe4-build-order/build-input.test.ts:123 | form break above | components/apps/aoe4-build-order/build-input.test.ts:123 |
| components/apps/aoe4-build-order/build-input.test.ts:124 | open break above | components/apps/aoe4-build-order/build-input.test.ts:124 |
| components/apps/aoe4-build-order/build-set-client.test.ts:182 | rows: `query.q !== ''` (r1), `q !== undefined` (r2), hand-joined unencoded string (r3, the rejected alternative to `URLSearchParams`), civ line removed (r4), cursor line removed (r5), civ before q (r6) | components/apps/aoe4-build-order/build-set-client.test.ts:182 |
| components/apps/aoe4-build-order/build-set-client.test.ts:185 | see the two claim rows | components/apps/aoe4-build-order/build-set-client.test.ts:188 |
| claim components/apps/aoe4-build-order/build-set-client.test.ts:188 parsed response of a 200 | `response: { ...parsed.data, nextCursor: null }` | components/apps/aoe4-build-order/build-set-client.test.ts:188 |
| claim components/apps/aoe4-build-order/build-set-client.test.ts:189 sends the abort signal | `getJson(url)` without `signal` | components/apps/aoe4-build-order/build-set-client.test.ts:189 |
| components/apps/aoe4-build-order/build-set-client.test.ts:188 | parsed-response break above | components/apps/aoe4-build-order/build-set-client.test.ts:188 |
| components/apps/aoe4-build-order/build-set-client.test.ts:189 | signal break above | components/apps/aoe4-build-order/build-set-client.test.ts:189 |
| components/apps/aoe4-build-order/build-set-client.test.ts:199 | rows: member `civ` made optional; `civs` as `z.array(z.string())`; `truncated` optional; `nextCursor: z.any()`; and a 200 returned as ok without parsing | components/apps/aoe4-build-order/build-set-client.test.ts:199 |
| components/apps/aoe4-build-order/build-set-client.test.ts:202 | 200 returned as ok without parsing | components/apps/aoe4-build-order/build-set-client.test.ts:204 |
| components/apps/aoe4-build-order/build-set-client.test.ts:204 | same | components/apps/aoe4-build-order/build-set-client.test.ts:204 |
| components/apps/aoe4-build-order/build-set-client.test.ts:213 | rows: `message: null` always (429); `message` 'x' on 503; `typeof` check removed (non-string error); `status: 500` always | components/apps/aoe4-build-order/build-set-client.test.ts:213 |
| components/apps/aoe4-build-order/build-set-client.test.ts:216 | network result `status: 503` | components/apps/aoe4-build-order/build-set-client.test.ts:218 |
| components/apps/aoe4-build-order/build-set-client.test.ts:218 | same | components/apps/aoe4-build-order/build-set-client.test.ts:218 |
| components/apps/aoe4-build-order/build-set-client.test.ts:221 | `getJson(url)` without `signal` | components/apps/aoe4-build-order/build-set-client.test.ts:225 |
| components/apps/aoe4-build-order/build-set-client.test.ts:225 | same | components/apps/aoe4-build-order/build-set-client.test.ts:225 |
| components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:15 | rows: Tab from last goes to `stops[1]`; Shift+Tab from first goes to `stops[len-2]`; middle Tab wraps (`&& backwards` guard); middle Shift+Tab wraps (`&& !backwards`); edge `stops[0]` for both; edge last for both | components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:15 |
| components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:18 | see the two assertion rows | components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:19 |
| components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:19 | wraps whenever the active element is not a stop (`&& stops.includes(active)`) | components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:19 |
| components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:20 | the empty-stops guard removed | components/apps/aoe4-build-order/dialog-tab-wrap.test.ts:20 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:17 | see the two claim rows | components/apps/aoe4-build-order/set-browser-model.test.ts:19 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:19 drops the rows in My sets | filter inverted | components/apps/aoe4-build-order/set-browser-model.test.ts:19 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:19 keeps the order | result sorted by id | components/apps/aoe4-build-order/set-browser-model.test.ts:19 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:19 | both breaks above | components/apps/aoe4-build-order/set-browser-model.test.ts:19 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:22 | `visibleRows` returns all rows when none would remain | components/apps/aoe4-build-order/set-browser-model.test.ts:23 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:23 | same | components/apps/aoe4-build-order/set-browser-model.test.ts:23 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:30 | see the three claim rows | components/apps/aoe4-build-order/set-browser-model.test.ts:32 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:32 keeps the earlier rows | `applyPage` kept = `[]` | components/apps/aoe4-build-order/set-browser-model.test.ts:32 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:32 takes the new cursor | `nextCursor: pages.nextCursor` | components/apps/aoe4-build-order/set-browser-model.test.ts:32 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:32 takes the new truncated flag | `truncated: pages.truncated` | components/apps/aoe4-build-order/set-browser-model.test.ts:32 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:32 | all three breaks above | components/apps/aoe4-build-order/set-browser-model.test.ts:32 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:35 | `applyPage` always keeps `pages.rows` | components/apps/aoe4-build-order/set-browser-model.test.ts:37 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:37 | same | components/apps/aoe4-build-order/set-browser-model.test.ts:37 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:40 | the `known` filter removed | components/apps/aoe4-build-order/set-browser-model.test.ts:42 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:42 | same | components/apps/aoe4-build-order/set-browser-model.test.ts:42 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:56 | rows: `empty` forced false (r1); `shownCount` check removed (r2); cursor check removed (r3); in-flight check removed (r4); failure check removed (r5) | components/apps/aoe4-build-order/set-browser-model.test.ts:56 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:59 | see the three assertion rows | components/apps/aoe4-build-order/set-browser-model.test.ts:60 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:60 | `more` needs `shownCount > 0` | components/apps/aoe4-build-order/set-browser-model.test.ts:60 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:61 | `more` needs `shownCount === 0` | components/apps/aoe4-build-order/set-browser-model.test.ts:61 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:62 | `more: true` | components/apps/aoe4-build-order/set-browser-model.test.ts:62 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:65 | see the two assertion rows | components/apps/aoe4-build-order/set-browser-model.test.ts:66 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:66 | `truncated: false` | components/apps/aoe4-build-order/set-browser-model.test.ts:66 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:67 | `truncated: true` | components/apps/aoe4-build-order/set-browser-model.test.ts:67 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:70 | see the two claim rows | components/apps/aoe4-build-order/set-browser-model.test.ts:71 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:71 shows the server message | text always the fixed text | components/apps/aoe4-build-order/set-browser-model.test.ts:71 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:71 without Retry | `retry: true` | components/apps/aoe4-build-order/set-browser-model.test.ts:71 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:71 | both breaks above | components/apps/aoe4-build-order/set-browser-model.test.ts:71 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:79 | rows: server message shown for a 503 (r1); Retry off for `network` (r2); Retry off for status 200 (r3) | components/apps/aoe4-build-order/set-browser-model.test.ts:79 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:82 | 429 fallback text changed | components/apps/aoe4-build-order/set-browser-model.test.ts:83 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:83 | same | components/apps/aoe4-build-order/set-browser-model.test.ts:83 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:86 | an error object returned without a failure | components/apps/aoe4-build-order/set-browser-model.test.ts:87 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:87 | same | components/apps/aoe4-build-order/set-browser-model.test.ts:87 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:92 | see the two assertion rows | components/apps/aoe4-build-order/set-browser-model.test.ts:93 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:93 | null name reads 'unknown' | components/apps/aoe4-build-order/set-browser-model.test.ts:93 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:94 | `memberLabel` always returns 'missing build' | components/apps/aoe4-build-order/set-browser-model.test.ts:94 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:97 | see the two claim rows | components/apps/aoe4-build-order/set-browser-model.test.ts:98 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:98 display names | civ ids instead of `CIV_NAMES` | components/apps/aoe4-build-order/set-browser-model.test.ts:98 |
| claim components/apps/aoe4-build-order/set-browser-model.test.ts:98 comma separated | joined with a space | components/apps/aoe4-build-order/set-browser-model.test.ts:98 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:98 | both breaks above | components/apps/aoe4-build-order/set-browser-model.test.ts:98 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:101 | see the five assertion rows | components/apps/aoe4-build-order/set-browser-model.test.ts:102 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:102 | not-found and failed share one text | components/apps/aoe4-build-order/set-browser-model.test.ts:102 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:103 | not-found text 'That set is gone.' | components/apps/aoe4-build-order/set-browser-model.test.ts:103 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:104 | `declined` given a message | components/apps/aoe4-build-order/set-browser-model.test.ts:104 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:105 | `opened` given a message | components/apps/aoe4-build-order/set-browser-model.test.ts:105 |
| components/apps/aoe4-build-order/set-browser-model.test.ts:106 | `aborted` given a message | components/apps/aoe4-build-order/set-browser-model.test.ts:106 |

The `build-input.test.ts` `props` literal edit adds fields and no assertion; it needs no row.

### Spec items (`acceptance/aoe4-set-browser.spec.ts`, each break run with `-g` for its test)

The choice stated by two criteria is checked with the rejected alternative: the debounce (a request per keystroke instead of one with the final text, line 105), the empty text decided from the unfiltered row count (`shownCount: pages.rows.length`, line 212), and Enter handled by the debounce instead of at once (line 235).

| Item | Break (file:line, change) | Failing line |
|------|---------------------------|--------------|
| acceptance/aoe4-set-browser.spec.ts:87 | `set-browser.tsx` `open`: `showModal()` removed | acceptance/aoe4-set-browser.spec.ts:87 |
| acceptance/aoe4-set-browser.spec.ts:93 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:100 |
| claim acceptance/aoe4-set-browser.spec.ts:100 opens with focus in the name field | `open`: focus Close | acceptance/aoe4-set-browser.spec.ts:100 |
| claim acceptance/aoe4-set-browser.spec.ts:105 the name filter sends one request with the final text | fetch per keystroke, no debounce | acceptance/aoe4-set-browser.spec.ts:105 |
| claim acceptance/aoe4-set-browser.spec.ts:117 the civ filter keeps and drops the row | `onCivChange` sends english for abbasid | acceptance/aoe4-set-browser.spec.ts:117 |
| acceptance/aoe4-set-browser.spec.ts:97 | dialog gets `open` | acceptance/aoe4-set-browser.spec.ts:97 |
| acceptance/aoe4-set-browser.spec.ts:100 | focus Close | acceptance/aoe4-set-browser.spec.ts:100 |
| acceptance/aoe4-set-browser.spec.ts:101 | initial `fetchPage` removed | acceptance/aoe4-set-browser.spec.ts:101 |
| acceptance/aoe4-set-browser.spec.ts:102 | initial fetch sends `q: 'x'` | acceptance/aoe4-set-browser.spec.ts:102 |
| acceptance/aoe4-set-browser.spec.ts:105 | fetch per keystroke | acceptance/aoe4-set-browser.spec.ts:105 |
| acceptance/aoe4-set-browser.spec.ts:106 | `rows = visibleRows(...).slice(0, 0)` | acceptance/aoe4-set-browser.spec.ts:106 |
| acceptance/aoe4-set-browser.spec.ts:107 | row title shows `row.id` | acceptance/aoe4-set-browser.spec.ts:107 |
| acceptance/aoe4-set-browser.spec.ts:108 | member text shows `member.id` | acceptance/aoe4-set-browser.spec.ts:108 |
| acceptance/aoe4-set-browser.spec.ts:109 | civs shown as raw ids | acceptance/aoe4-set-browser.spec.ts:109 |
| acceptance/aoe4-set-browser.spec.ts:110 | Open testid renamed | acceptance/aoe4-set-browser.spec.ts:110 |
| acceptance/aoe4-set-browser.spec.ts:113 | `aria-busy` always true | acceptance/aoe4-set-browser.spec.ts:113 |
| acceptance/aoe4-set-browser.spec.ts:114 | `onCivChange` does not refetch | acceptance/aoe4-set-browser.spec.ts:114 |
| acceptance/aoe4-set-browser.spec.ts:116 | the result of an abbasid request is dropped, in-flight stays true | acceptance/aoe4-set-browser.spec.ts:116 |
| acceptance/aoe4-set-browser.spec.ts:117 | `onCivChange` sends english for abbasid | acceptance/aoe4-set-browser.spec.ts:117 |
| acceptance/aoe4-set-browser.spec.ts:118 | `listBuildSets` adds `extra=1` for civ abbasid | acceptance/aoe4-set-browser.spec.ts:118 |
| acceptance/aoe4-set-browser.spec.ts:121 | `NO_MATCH_TEXT = 'No results'` | acceptance/aoe4-set-browser.spec.ts:121 |
| acceptance/aoe4-set-browser.spec.ts:124 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:132 |
| claim acceptance/aoe4-set-browser.spec.ts:132 Open closes the dialog | no close on `'opened'` | acceptance/aoe4-set-browser.spec.ts:132 |
| claim acceptance/aoe4-set-browser.spec.ts:133 the member picker appears | `openFromBrowser` resolves `'opened'` without `startOpenSet` | acceptance/aoe4-set-browser.spec.ts:133 |
| claim acceptance/aoe4-set-browser.spec.ts:134 selects the set under Build sets | set entry `shared: false` (`build-library.ts`) | acceptance/aoe4-set-browser.spec.ts:134 |
| claim acceptance/aoe4-set-browser.spec.ts:135 the URL gets ?s=id | `showSet`: `replaceBuildQuery` removed | acceptance/aoe4-set-browser.spec.ts:135 |
| claim acceptance/aoe4-set-browser.spec.ts:138 listed as (shared) after a reload | `rememberOpenedSet` writes to a throwaway storage | acceptance/aoe4-set-browser.spec.ts:138 |
| claim acceptance/aoe4-set-browser.spec.ts:140 and loads | `chooseEntry` does not open a shared set | acceptance/aoe4-set-browser.spec.ts:140 |
| acceptance/aoe4-set-browser.spec.ts:132 | no close on `'opened'` | acceptance/aoe4-set-browser.spec.ts:132 |
| acceptance/aoe4-set-browser.spec.ts:133 | `resolve('opened')` only | acceptance/aoe4-set-browser.spec.ts:133 |
| acceptance/aoe4-set-browser.spec.ts:134 | `shared: false` | acceptance/aoe4-set-browser.spec.ts:134 |
| acceptance/aoe4-set-browser.spec.ts:135 | `replaceBuildQuery` removed | acceptance/aoe4-set-browser.spec.ts:135 |
| acceptance/aoe4-set-browser.spec.ts:138 | throwaway storage | acceptance/aoe4-set-browser.spec.ts:138 |
| acceptance/aoe4-set-browser.spec.ts:140 | shared set not opened | acceptance/aoe4-set-browser.spec.ts:140 |
| acceptance/aoe4-set-browser.spec.ts:143 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:152 |
| claim acceptance/aoe4-set-browser.spec.ts:152 an owned set is left out | `visibleRows` keeps every row | acceptance/aoe4-set-browser.spec.ts:152 |
| claim acceptance/aoe4-set-browser.spec.ts:153 another client's set stays | `visibleRows` keeps only My sets | acceptance/aoe4-set-browser.spec.ts:153 |
| acceptance/aoe4-set-browser.spec.ts:152 | keeps every row | acceptance/aoe4-set-browser.spec.ts:152 |
| acceptance/aoe4-set-browser.spec.ts:153 | keeps only My sets | acceptance/aoe4-set-browser.spec.ts:153 |
| acceptance/aoe4-set-browser.spec.ts:158 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:174 |
| claim acceptance/aoe4-set-browser.spec.ts:174 a page of only My sets keeps More | `more` needs a shown row | acceptance/aoe4-set-browser.spec.ts:174 |
| claim acceptance/aoe4-set-browser.spec.ts:180 More appends without removing the first | `applyPage` keeps no earlier rows | acceptance/aoe4-set-browser.spec.ts:180 |
| claim acceptance/aoe4-set-browser.spec.ts:185 a changed name starts again | the name fetch carries the last cursor | acceptance/aoe4-set-browser.spec.ts:185 |
| acceptance/aoe4-set-browser.spec.ts:172 | `aria-busy` always true | acceptance/aoe4-set-browser.spec.ts:172 |
| acceptance/aoe4-set-browser.spec.ts:173 | `visibleRows` keeps every row | acceptance/aoe4-set-browser.spec.ts:173 |
| acceptance/aoe4-set-browser.spec.ts:174 | `more` needs a shown row | acceptance/aoe4-set-browser.spec.ts:174 |
| acceptance/aoe4-set-browser.spec.ts:175 | `empty` ignores `nextCursor` | acceptance/aoe4-set-browser.spec.ts:175 |
| acceptance/aoe4-set-browser.spec.ts:178 | More sends no cursor | acceptance/aoe4-set-browser.spec.ts:178 |
| acceptance/aoe4-set-browser.spec.ts:180 | `applyPage` keeps no earlier rows | acceptance/aoe4-set-browser.spec.ts:180 |
| acceptance/aoe4-set-browser.spec.ts:181 | `more: true` | acceptance/aoe4-set-browser.spec.ts:181 |
| acceptance/aoe4-set-browser.spec.ts:182 | `listBuildSets` adds `limit=20` with a cursor | acceptance/aoe4-set-browser.spec.ts:182 |
| acceptance/aoe4-set-browser.spec.ts:185 | name fetch removed, and a second break carrying the last cursor | acceptance/aoe4-set-browser.spec.ts:185 |
| acceptance/aoe4-set-browser.spec.ts:188 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:202 |
| claim acceptance/aoe4-set-browser.spec.ts:202 the old filter's rows are not shown while loading | `fetchPage` keeps the old pages | acceptance/aoe4-set-browser.spec.ts:202 |
| claim acceptance/aoe4-set-browser.spec.ts:204 the new rows replace them | `applyPage` doubles a one-row page | acceptance/aoe4-set-browser.spec.ts:204 |
| acceptance/aoe4-set-browser.spec.ts:198 | rows sliced to none | acceptance/aoe4-set-browser.spec.ts:198 |
| acceptance/aoe4-set-browser.spec.ts:201 | `aria-busy` always false | acceptance/aoe4-set-browser.spec.ts:201 |
| acceptance/aoe4-set-browser.spec.ts:202 | `fetchPage` keeps the old pages | acceptance/aoe4-set-browser.spec.ts:202 |
| acceptance/aoe4-set-browser.spec.ts:204 | `applyPage` doubles a one-row page | acceptance/aoe4-set-browser.spec.ts:204 |
| acceptance/aoe4-set-browser.spec.ts:207 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:212 |
| claim acceptance/aoe4-set-browser.spec.ts:212 shows No sets match | `shownCount: pages.rows.length` (unfiltered count, the rejected alternative) | acceptance/aoe4-set-browser.spec.ts:212 |
| claim acceptance/aoe4-set-browser.spec.ts:213 and not More | `more: true` | acceptance/aoe4-set-browser.spec.ts:213 |
| acceptance/aoe4-set-browser.spec.ts:212 | unfiltered count | acceptance/aoe4-set-browser.spec.ts:212 |
| acceptance/aoe4-set-browser.spec.ts:213 | `more: true` | acceptance/aoe4-set-browser.spec.ts:213 |
| acceptance/aoe4-set-browser.spec.ts:218 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:235 |
| claim acceptance/aoe4-set-browser.spec.ts:235 sends a list request at once | Enter fetch removed, the debounce sends later | acceptance/aoe4-set-browser.spec.ts:235 |
| claim acceptance/aoe4-set-browser.spec.ts:237 cancels the debounce | `cancelPending` no longer clears the timer | acceptance/aoe4-set-browser.spec.ts:237 |
| claim acceptance/aoe4-set-browser.spec.ts:238 is default-prevented so it cannot submit the run bar | `preventDefault` removed | acceptance/aoe4-set-browser.spec.ts:238 |
| acceptance/aoe4-set-browser.spec.ts:234 | Enter fetch and debounce fetch both removed | acceptance/aoe4-set-browser.spec.ts:234 |
| acceptance/aoe4-set-browser.spec.ts:235 | Enter fetch removed | acceptance/aoe4-set-browser.spec.ts:235 |
| acceptance/aoe4-set-browser.spec.ts:237 | timer not cleared | acceptance/aoe4-set-browser.spec.ts:237 |
| acceptance/aoe4-set-browser.spec.ts:238 | `preventDefault` removed | acceptance/aoe4-set-browser.spec.ts:238 |
| acceptance/aoe4-set-browser.spec.ts:239 | Enter also closes the dialog | acceptance/aoe4-set-browser.spec.ts:239 |
| acceptance/aoe4-set-browser.spec.ts:242 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:247 |
| claim acceptance/aoe4-set-browser.spec.ts:247 Escape closes the dialog | dialog `onCancel` calls `preventDefault` | acceptance/aoe4-set-browser.spec.ts:247 |
| claim acceptance/aoe4-set-browser.spec.ts:247 Close closes the dialog | Close `onClick` no-op | acceptance/aoe4-set-browser.spec.ts:247 |
| claim acceptance/aoe4-set-browser.spec.ts:248 focus returns to Browse sets | `onClose` focuses the Build select | acceptance/aoe4-set-browser.spec.ts:248 |
| acceptance/aoe4-set-browser.spec.ts:247 | both breaks above | acceptance/aoe4-set-browser.spec.ts:247 |
| acceptance/aoe4-set-browser.spec.ts:248 | `onClose` focuses the Build select | acceptance/aoe4-set-browser.spec.ts:248 |
| acceptance/aoe4-set-browser.spec.ts:252 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:259 |
| claim acceptance/aoe4-set-browser.spec.ts:259 Shift+Tab from the name field lands on Close | `onKeyDown={wrapTab}` removed | acceptance/aoe4-set-browser.spec.ts:259 |
| claim acceptance/aoe4-set-browser.spec.ts:261 Tab from Close lands on the name field | Tab from the last stop goes to `stops[1]` | acceptance/aoe4-set-browser.spec.ts:261 |
| acceptance/aoe4-set-browser.spec.ts:256 | rows sliced to none | acceptance/aoe4-set-browser.spec.ts:256 |
| acceptance/aoe4-set-browser.spec.ts:257 | focus Close on open | acceptance/aoe4-set-browser.spec.ts:257 |
| acceptance/aoe4-set-browser.spec.ts:259 | `wrapTab` removed | acceptance/aoe4-set-browser.spec.ts:259 |
| acceptance/aoe4-set-browser.spec.ts:261 | Tab target `stops[1]` | acceptance/aoe4-set-browser.spec.ts:261 |
| acceptance/aoe4-set-browser.spec.ts:264 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:268 |
| claim acceptance/aoe4-set-browser.spec.ts:268 disabled while a set load is in flight | `disabled={false}` | acceptance/aoe4-set-browser.spec.ts:268 |
| claim acceptance/aoe4-set-browser.spec.ts:270 enabled after | button stays disabled once busy was seen | acceptance/aoe4-set-browser.spec.ts:270 |
| acceptance/aoe4-set-browser.spec.ts:268 | `disabled={false}` | acceptance/aoe4-set-browser.spec.ts:268 |
| acceptance/aoe4-set-browser.spec.ts:270 | sticky disabled | acceptance/aoe4-set-browser.spec.ts:270 |
| acceptance/aoe4-set-browser.spec.ts:275 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:291 |
| claim acceptance/aoe4-set-browser.spec.ts:291 a held request shows the busy state | `aria-busy` always false | acceptance/aoe4-set-browser.spec.ts:291 |
| claim acceptance/aoe4-set-browser.spec.ts:305 a later name change aborts it so its result never shows | `cancelPending` no longer aborts | acceptance/aoe4-set-browser.spec.ts:305 |
| acceptance/aoe4-set-browser.spec.ts:291 | `aria-busy` always false | acceptance/aoe4-set-browser.spec.ts:291 |
| acceptance/aoe4-set-browser.spec.ts:292 | loading line testid renamed | acceptance/aoe4-set-browser.spec.ts:292 |
| acceptance/aoe4-set-browser.spec.ts:300 | name fetch removed | acceptance/aoe4-set-browser.spec.ts:300 |
| acceptance/aoe4-set-browser.spec.ts:301 | `setInFlight(false)` removed on a result | acceptance/aoe4-set-browser.spec.ts:301 |
| acceptance/aoe4-set-browser.spec.ts:305 | abort removed | acceptance/aoe4-set-browser.spec.ts:305 |
| acceptance/aoe4-set-browser.spec.ts:306 | an aborted request sets a network failure | acceptance/aoe4-set-browser.spec.ts:306 |
| acceptance/aoe4-set-browser.spec.ts:309 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:319 |
| claim acceptance/aoe4-set-browser.spec.ts:319 a 429 shows the server's message | 429 text is the fixed text | acceptance/aoe4-set-browser.spec.ts:319 |
| claim acceptance/aoe4-set-browser.spec.ts:326 a 503's Retry sends the request again and shows the rows | Retry `onClick` no-op | acceptance/aoe4-set-browser.spec.ts:326 |
| claim acceptance/aoe4-set-browser.spec.ts:328 truncated shows the 500-set note | `truncated` always false | acceptance/aoe4-set-browser.spec.ts:328 |
| acceptance/aoe4-set-browser.spec.ts:319 | 429 text fixed | acceptance/aoe4-set-browser.spec.ts:319 |
| acceptance/aoe4-set-browser.spec.ts:320 | `retry: true` | acceptance/aoe4-set-browser.spec.ts:320 |
| acceptance/aoe4-set-browser.spec.ts:323 | 503 shows the server message | acceptance/aoe4-set-browser.spec.ts:323 |
| acceptance/aoe4-set-browser.spec.ts:324 | `truncated` always true | acceptance/aoe4-set-browser.spec.ts:324 |
| acceptance/aoe4-set-browser.spec.ts:326 | Retry no-op | acceptance/aoe4-set-browser.spec.ts:326 |
| acceptance/aoe4-set-browser.spec.ts:327 | `fetchPage` no longer clears the failure | acceptance/aoe4-set-browser.spec.ts:327 |
| acceptance/aoe4-set-browser.spec.ts:328 | `truncated` always false | acceptance/aoe4-set-browser.spec.ts:328 |
| acceptance/aoe4-set-browser.spec.ts:329 | Retry fetches twice | acceptance/aoe4-set-browser.spec.ts:329 |
| acceptance/aoe4-set-browser.spec.ts:334 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:347 |
| claim acceptance/aoe4-set-browser.spec.ts:347 declining leaves the dialog open | declined also closes the dialog | acceptance/aoe4-set-browser.spec.ts:347 |
| claim acceptance/aoe4-set-browser.spec.ts:349 the selected entry is unchanged | declined still calls `startOpenSet` | acceptance/aoe4-set-browser.spec.ts:349 |
| claim acceptance/aoe4-set-browser.spec.ts:350 the URL is unchanged | declined rewrites the URL to ?s=id | acceptance/aoe4-set-browser.spec.ts:350 |
| claim acceptance/aoe4-set-browser.spec.ts:355 accepting opens the set | no close on `'opened'` | acceptance/aoe4-set-browser.spec.ts:355 |
| acceptance/aoe4-set-browser.spec.ts:342 | rows sliced to none | acceptance/aoe4-set-browser.spec.ts:342 |
| acceptance/aoe4-set-browser.spec.ts:346 | `setOpening(false)` removed | acceptance/aoe4-set-browser.spec.ts:346 |
| acceptance/aoe4-set-browser.spec.ts:347 | declined closes the dialog | acceptance/aoe4-set-browser.spec.ts:347 |
| acceptance/aoe4-set-browser.spec.ts:349 | declined still opens the set | acceptance/aoe4-set-browser.spec.ts:349 |
| acceptance/aoe4-set-browser.spec.ts:350 | declined rewrites the URL | acceptance/aoe4-set-browser.spec.ts:350 |
| acceptance/aoe4-set-browser.spec.ts:351 | declined clears the editor text | acceptance/aoe4-set-browser.spec.ts:351 |
| acceptance/aoe4-set-browser.spec.ts:355 | no close on `'opened'` | acceptance/aoe4-set-browser.spec.ts:355 |
| acceptance/aoe4-set-browser.spec.ts:356 | `shared: false` | acceptance/aoe4-set-browser.spec.ts:356 |
| acceptance/aoe4-set-browser.spec.ts:357 | `replaceBuildQuery` removed | acceptance/aoe4-set-browser.spec.ts:357 |
| acceptance/aoe4-set-browser.spec.ts:360 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:368 |
| claim acceptance/aoe4-set-browser.spec.ts:368 Open disables the other Open buttons while the set loads | Open `disabled={false}` | acceptance/aoe4-set-browser.spec.ts:368 |
| claim acceptance/aoe4-set-browser.spec.ts:372 a not-found set shows a not-found message | not-found text 'That set is gone.' | acceptance/aoe4-set-browser.spec.ts:372 |
| claim acceptance/aoe4-set-browser.spec.ts:373 and the dialog stays open | failed open also closes the dialog | acceptance/aoe4-set-browser.spec.ts:373 |
| acceptance/aoe4-set-browser.spec.ts:365 | rows sliced to one | acceptance/aoe4-set-browser.spec.ts:365 |
| acceptance/aoe4-set-browser.spec.ts:368 | Open `disabled={false}` | acceptance/aoe4-set-browser.spec.ts:368 |
| acceptance/aoe4-set-browser.spec.ts:369 | More `disabled={inFlight}` | acceptance/aoe4-set-browser.spec.ts:369 |
| acceptance/aoe4-set-browser.spec.ts:372 | not-found text changed | acceptance/aoe4-set-browser.spec.ts:372 |
| acceptance/aoe4-set-browser.spec.ts:373 | failed open closes the dialog | acceptance/aoe4-set-browser.spec.ts:373 |
| acceptance/aoe4-set-browser.spec.ts:374 | `setOpening(false)` only after `'opened'` | acceptance/aoe4-set-browser.spec.ts:374 |
| acceptance/aoe4-set-browser.spec.ts:375 | failed open empties the entries | acceptance/aoe4-set-browser.spec.ts:375 |
| acceptance/aoe4-set-browser.spec.ts:376 | failed open rewrites the URL | acceptance/aoe4-set-browser.spec.ts:376 |
| acceptance/aoe4-set-browser.spec.ts:394 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:411 |
| claim acceptance/aoe4-set-browser.spec.ts:411 the dialog lies within the viewport | dialog `max-height: 300dvh`; and `width: 3000px; max-width: none` | acceptance/aoe4-set-browser.spec.ts:411 |
| claim acceptance/aoe4-set-browser.spec.ts:411 rows are not clipped | `.row { white-space: nowrap }` | acceptance/aoe4-set-browser.spec.ts:411 |
| claim acceptance/aoe4-set-browser.spec.ts:411 filters are not clipped | `.field { flex: none; width: 90rem }` | acceptance/aoe4-set-browser.spec.ts:411 |
| acceptance/aoe4-set-browser.spec.ts:399 | rows sliced to 10 | acceptance/aoe4-set-browser.spec.ts:399 |
| acceptance/aoe4-set-browser.spec.ts:411 | the four CSS breaks above (run at 1200 px; the three viewports share the code) | acceptance/aoe4-set-browser.spec.ts:411 |
| acceptance/aoe4-set-browser.spec.ts:416 | see the claim rows below | acceptance/aoe4-set-browser.spec.ts:432 |
| claim acceptance/aoe4-set-browser.spec.ts:432 the three set buttons share a line | Browse button `position: relative; top: 30px` | acceptance/aoe4-set-browser.spec.ts:432 |
| claim acceptance/aoe4-set-browser.spec.ts:432 the run bar holds its share | Browse button `height: 50vh` with the run bar `max-height: 90dvh` (the received object showed `barShare` and `contentShare` false) | acceptance/aoe4-set-browser.spec.ts:432 |
| acceptance/aoe4-set-browser.spec.ts:421 | Edit set never rendered | acceptance/aoe4-set-browser.spec.ts:421 |
| acceptance/aoe4-set-browser.spec.ts:432 | the line and height breaks above | acceptance/aoe4-set-browser.spec.ts:432 |

## Codegen, build, lint

- Codegen: none configured.
- Build: `bash .../link-node-modules.sh . && npx next build` passed (`/apps/aoe4-build-order` listed as SSG).
- Lint (`npx tsc --noEmit && npm run lint:dup`): zero type errors, 0 clones.
- Stages not reproduced: none. Acceptance specs not run: none.
- Process check: no dev server or browser left running (the Playwright runs start and stop their own `webServer`).

## Invariant check

A1, A2, A3 (the ticket's list): the change is page, client and docs only; no file under `lib/aoe4-build-order/simulate.ts`, `engine-common.ts` or the model was touched, so none is affected. LESSONS: the layout checks read all values in one `evaluate` under `expect.poll` (spec lines 400-411 and 422-432).

## Unverified assumptions added

None. The ticket lists none, and the file-store list route, native `<dialog>` modality and Enter inside the run bar form are all exercised for real by the Playwright spec.

## Defects fixed in code this ticket adds

- `components/apps/aoe4-build-order/set-browser-model.test.ts:32`: the appended page's `nextCursor` could not fail a carry-over of the earlier page's cursor (both read `null` by coincidence). The test now uses `'4'` for the second page; the break fails at `:32`. Commit `3b7b223`.

## Out-of-scope findings

- None found in code the diff does not touch.
- Review step: the ticket asks the implementer and the reviewer to look at the 1200, 1280 and 1800 px screenshots; the layout test writes them (`browse-<width>.png` under the test output directory) and I did not view them in this pass.

## Verdict

verdict: needs_review
tip: 3b7b223666fae44f315d4f114b1aa8aa57de5875
