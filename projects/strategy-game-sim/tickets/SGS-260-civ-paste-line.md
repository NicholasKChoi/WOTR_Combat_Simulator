# SGS-260: Add the `civ:` paste line, and pick search data by the template's civ

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M18
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator A1, A3
- **Unverified assumptions**: none
- **LOC estimate**: 200 (business logic: `parse-text.ts` civ-line scan, parse, format and `textCiv` about 100; `text-to-build.ts` line mapping about 10; `search/template.ts` mismatch issue about 20; the civ-keyed data loader seam in `search-worker-handler.ts`, `search/cli-run.ts`, `search.worker.ts` and `scripts/build-search.ts` about 40; tests and docs excluded)
- **Depends on**: SGS-258
- **On merge**: none
- **Source**: M18.3 (paste line, round trip, search templates) and M18.5 (format and search docs, round-trip unit tests) of `MILESTONES.md`; `design/M18.md` Contracts (Paste text, Search), Behavior rules (paste parse, format, search), Caller table; outline C of `plans/M18-20261221.md`

## Context

An order's civ cannot be written in paste text today: `parseBuildOrderText` hardcodes `civ: 'english'` and `formatBuildOrderText` emits no header, so a stored Abbasid order loses its civ when turned back into text, and the search worker and CLI always load English data. This ticket adds an optional first line `civ: <id>`, omitted for English so every existing build, link and template text is unchanged byte for byte, and makes the search runners load data by the template's civ. It changes the `parseBuildOrderText` / `formatBuildOrderText` contract every saved link uses, hence `high`.

## Scope

All paths are under the repo root; code is read at `origin/main`. Names from SGS-258 (`CivId`, `CIV_IDS`, `DEFAULT_CIV`, `isCivId` in `model.ts`, `ABBASID` in `test-helpers.ts`, `loadGameData('abbasid')`) are used exactly.

**Paste grammar** (`lib/aoe4-build-order/parse-text.ts`, `parseBuildOrderText`): a line whose first token is exactly `civ:` is the civ line (`civ:` is one token followed by one id token; `civ:abbasid` with no space is not a civ line and fails as any unknown line does). Rules, each pinned by Acceptance criteria:
- the parsed order's `civ` is the id of the first valid civ line, or `DEFAULT_CIV` with none; `civ: english` written explicitly is accepted;
- comment, blank and `#search` lines before it are skipped as today;
- syntax issues, each carrying the existing `line N: ` prefix and the line: `unknown civ "<x>"` for an id outside `CIV_IDS` (use `isCivId`, so prototype names like `constructor` are unknown); a `civ:` line with no id, or with extra tokens, is a syntax issue worded by the implementer; `the civ line must come before the start line and every step`; `only one civ line is allowed` (reported on the second, the first wins);
- after any civ issue the order keeps the earlier valid civ, else `DEFAULT_CIV`, so the rest validates against that civ's catalog.

`BuildOrderLines` (`model.ts`) gains `civ?: number`, the 1-based line index of the accepted civ line. Update the comment above it ("no start means no start line") only as needed.

**`textCiv(text: string): CivId`** (`parse-text.ts`): the same scan without a full parse. It returns the civ `parseBuildOrderText` would put on the order for the same text, so it returns `DEFAULT_CIV` for no line, an unknown id, a malformed line, and a civ line that is misplaced (after the start line or a step) or a second one. Keep the scan and the parse in agreement by construction (one shared line classifier is the natural way; how is the implementer's choice).

**Formatter** (`formatBuildOrderText`): emits `civ: <id>` as the first line only when `order.civ !== DEFAULT_CIV`; for a `DEFAULT_CIV` order the output is byte-identical to today. Update its doc comment ("drops civ, name and source").

**Validation mapping** (`lib/aoe4-build-order/text-to-build.ts`, `textToBuildOrder`): the catalog's `civ: unknown civ "<x>"` issue (raised when the text's civ differs from the catalog's) gets `line` set to `lines.civ` when the text has an accepted civ line, on both the parsed and the partial-order paths. A civ id that is not a `CivId` never reaches the catalog from text, because the parser falls back to English and reports its own syntax issue; the catalog's `unknown civ` issue stays for JSON bodies.

**Search template** (`lib/aoe4-build-order/search/template.ts`): the template body reader already passes a `civ:` line through as a text line (`readLine` only special-cases `#if`, `#repeat` and `#end`, and `textParts` finds no hole in it); `expandSearchTemplate` and its `lineMap` keep it as an ordinary line. `parseSearchTemplate(text, data)` adds one issue when `textCiv(text) !== data.civ`, with the message `template civ "<a>" does not match the search data "<b>"` (the design fixes it; `<a>` the template's civ, `<b>` `data.civ`), on the civ line when there is one else line 1, in the same pass as the other issues (so it is not hidden by them and the start-point paste check, which runs only when no issue was found, does not repeat it). The `TemplateIssue` code is one of the existing codes, picked by the implementer and listed in the search doc's Issues table. A template whose civ line is inside a block the start point does not expand has its `textCiv` read from the raw text, so the start-point paste check reports the civ difference as a `paste` issue instead of passing silently.

**Search runners load data by the template's civ** (design: `loadGameData(textCiv(templateText))`): so a test can observe the pick, the data dependency of `handleSearchStart` (`components/apps/aoe4-build-order/search-worker-handler.ts`, `deps.data`) and the third parameter of `runBuildSearch` (`lib/aoe4-build-order/search/cli-run.ts`) become a loader from `CivId` to `GameData`, called with `textCiv` of the template text once the text is known. `search.worker.ts` and `scripts/build-search.ts` pass `loadGameData`. `SearchForm`, `SearchWorkerRequest` and `searchFormLines` do not change. Every existing test that passes a fixed `data` to these two functions (examples: `search-worker-handler.test.ts`, `cli-run.test.ts`) passes a loader returning the same data instead, with its assertions unchanged.

**Tests that depend on the change**: search found no test pinning the set of keys of `BuildOrderLines`, and no test asserting a paste text has no civ line. `parse-text.test.ts` "drops civ, name and source" keeps its assertion (its civ is English). A test of the changed behavior gets the new expected value; any other keeps its expected value.

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code):
- `docs/aoe4-build-order-format.md`: Build order input "JSON" sentence (`civ` = `english`; state the two ids and the default); Paste format (the intro says one step per line and gives no civ line; add the line, its placement rules, the omit-for-English rule and the three new issues); the `Issues` paragraph about which issues carry `line` (a civ-line issue and the mapped `unknown civ` issue carry the civ line); the `unknown-id` row if it must say the civ comes from the text. The data/route diagram and route text belong to the catalog-per-civ ticket, which edits the same file; touch only the sentences above.
- `docs/aoe4-build-order-search.md`: Templates (the civ line, same rule as paste text, and that the template's civ picks the data), Issues table (the mismatch issue and its code), The runner (which data it loads).
- Source comments: the header of `parse-text.ts` and the doc comments of `parseBuildOrderText` and `formatBuildOrderText`; the `BuildOrderLines` comment; the `search.worker.ts` and `scripts/build-search.ts` header comments if they say English; `lib/aoe4-build-order/README.md` line naming `loadGameData('english')` for `search.worker.ts`.

**Out of scope:** the page, `CivSelect`, `useSetRuns`, library entries and the editor toolbar; the routes, `civ-catalog.ts`, OpenAPI and `unmodeled-age-up` (the catalog-per-civ ticket); the Abbasid build fixture; Playwright. No new shipped template, and the two shipped templates are not edited.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A text with `civ: abbasid` as its first line parses to an order whose `civ` is `abbasid`, with `lines.civ` equal to that line's 1-based number and the other lines' numbers unchanged; a text with no civ line gives `english` and no `lines.civ`; `civ: english` is accepted and gives `english`. Blank, `#` comment and `#search` lines before the civ line are allowed and keep their line numbers.
- [ ] Civ-line failures, each a `syntax` issue carrying that line and the existing `line N:` message prefix: `civ: french` and `civ: constructor` give `unknown civ "<x>"` and the order's civ is `english`; `civ:` with no id, and `civ: abbasid extra`, are issues; a civ line after the `start` line or after a step gives `the civ line must come before the start line and every step` and the order keeps its earlier civ or `english`; a second civ line gives `only one civ line is allowed` on the second line and the first one's civ wins. `civ:abbasid` (no space) is an issue and is not treated as a civ line. A test fails if the unknown-id check is an `in` or plain-object lookup, or if the second line's civ wins.
- [ ] `textCiv` agrees with the parser: over a table covering every case in the two criteria above (valid, explicit english, absent, unknown, no id, misplaced, duplicate, glued `civ:abbasid`, civ line after comments), `textCiv(text)` equals the `civ` of the parsed order, whether the parse succeeded or returned a partial order. A test fails if `textCiv` returns the second civ line's id, a misplaced line's id, or an unknown id.
- [ ] Formatting an Abbasid order gives `civ: abbasid` as the first line, before the `start` line; formatting an English order never emits a `civ:` line. For every shipped build with civ `english` (the test first asserts at least one exists) the formatted text equals the `start` line (when the build has one) followed by one `formatBuildStep` line per step, joined by `\n`, which does not use the civ code; and the implementer's report records the base and branch SHA-256 of `formatBuildOrderText` over every shipped build (English only; none exists with another civ before the Abbasid fixture lands) and over the body of each `data/aoe4-build-order/search/*.search.txt`, equal at both SHAs.
- [ ] Round trip: an Abbasid order with a start and several steps formats, parses back to an equal order (same civ, steps and start), and formats to the same text; parsing a text with an explicit `civ: english` and formatting it drops the line, and the result parses to the same order. A test fails if the formatter omits the line for every civ or emits it for English.
- [ ] `textToBuildOrder` with an Abbasid text against an English catalog fails with the catalog's `unknown civ` issue whose `line` is the civ line's number, both when the rest of the text parses and when another line has a syntax error (the partial-order path); against the Abbasid catalog (`buildOrderCatalog(ABBASID)`) the same text validates its civ with no civ issue. An English text against the English catalog is unaffected.
- [ ] `parseSearchTemplate` with an Abbasid-civ template body and English data fails with `template civ "abbasid" does not match the search data "english"` on the civ line, and an English template (no civ line) against Abbasid data fails with the message naming `english` and `abbasid` on line 1; the issue is reported together with the other issues of a template that has them, and not twice. An Abbasid template valid for Abbasid data (holes and constraints unchanged) parses ok and `expandSearchTemplate` output keeps the `civ:` line as its first line with `lineMap` pointing at its template line. A template whose only civ line sits in a `#if` block the start point skips fails with a `paste` issue instead of passing.
- [ ] Both shipped templates still parse against English data with no issue and have no `civ:` line, and the existing `examples.test.ts` assertions are unchanged and pass; the two files are not modified by this change.
- [ ] `handleSearchStart` and `runBuildSearch` request data for the civ of the template text: a test with a loader that records its argument sees `abbasid` for a template with `civ: abbasid`, and `english` for a template with no civ line or with an unknown civ id; a run on an Abbasid template with the Abbasid data returns candidates and finishes, and its best text starts with the `civ:` line. A test fails if the loader is called with a fixed `english`.
- [ ] Review-checked docs: the format doc's paste-format and issues sections state the civ line, its placement and omission for English, the three issue messages, and which issues carry `line`; the search doc's Templates, Issues table and runner sections state the civ line, the mismatch issue and that the data follows the template's civ; no sentence in either doc, `lib/aoe4-build-order/README.md`, or the source comments Scope lists still says paste text cannot name a civ, that `civ` is always `english` in paste, or that the search runners load English data. No doc quotes a count or a time.
- [ ] No INVARIANTS.md regressions

## Open questions

none
