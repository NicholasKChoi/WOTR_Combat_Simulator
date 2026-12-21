# SGS-260 implementer report

- Ticket: `tickets/SGS-260-civ-paste-line.md` (Feature, risk high, first pass; no Rework section)
- Branch: `sgs-260-civ-paste-line`, base `origin/main` (a84a69d, SGS-258 integrated)
- Tip: `e6d28b7eadb195371149baed14f2266961518286` (one commit on the base)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-260-civ-paste-line`
- New checkout, so the own-commit check was skipped (common.md Skips).

## Files touched

- `lib/aoe4-build-order/parse-text.ts`: one lexical line classifier (`lineKind`: skipped, civ, content) shared by `scanCivLines`, `parseBuildOrderText`, `textCiv` and `firstCivLine`; civ-line issues; `lines.civ`; formatter writes `civ: <id>` first for a civ other than `DEFAULT_CIV`; header and doc comments.
- `lib/aoe4-build-order/model.ts`: `BuildOrderLines.civ?: number` and its comment.
- `lib/aoe4-build-order/schema.ts`: `toOrderIssue` gives the catalog's `civ` issue `line: lines.civ` when the lines have one (one line).
- `lib/aoe4-build-order/search/template.ts`: the template-civ mismatch issue (code `paste`) in the main issue pass; doc comment of `parseSearchTemplate`.
- `lib/aoe4-build-order/search/cli-run.ts`: third parameter is a `(civ: CivId) => GameData` loader, called with `textCiv` of the template text once it is read.
- `components/apps/aoe4-build-order/search-worker-handler.ts`: `deps.data` is the same kind of loader, called with `textCiv(request.templateText)`.
- `components/apps/aoe4-build-order/search.worker.ts`, `scripts/build-search.ts`: pass `loadGameData`.
- `docs/aoe4-build-order-format.md`: JSON civ sentence, Paste format civ line and its rules and issues, `start` formatting order, Issues `line` paragraph, `unknown-id` row.
- `docs/aoe4-build-order-search.md`: Templates civ paragraph, Issues `paste` row, The runner data sentence.
- `lib/aoe4-build-order/README.md`: `search.worker.ts` line.
- Tests: `parse-text.test.ts`, `text-to-build.test.ts`, `search/template.test.ts`, `search/cli-run.test.ts`, `search-worker-handler.test.ts`.

Deviation from Scope, stated so review can judge it: the ticket puts the `unknown civ` line mapping in `text-to-build.ts`. I put it in `schema.ts` `toOrderIssue`, which already maps `start` and step issues to lines from the `lines` that `textToBuildOrder` passes on both its paths. The behavior is the one the ticket asks for: the message stays `civ: unknown civ "<x>"` and `line` is `lines.civ`, on the parsed path and on the partial-order path. Doing it in `text-to-build.ts` would have meant matching the issue by its message text, because the issue path is gone by then. `text-to-build.ts` is unchanged. The JSON route passes no `lines`, so its issue is unchanged.

## Tests run

- Five touched test files: 505 passed, 0 failed.
- `npm test` (full suite): 132 files passed and 1 skipped; 4327 tests passed and 2 skipped. The 2 skips are the pre-existing `blob-build-store.live.test.ts` ones (REPO.md Tooling gaps).
- What the tests check:
  - Only the first civ line can set the civ, and only when no content line (any non-blank, non-`#` line, parsed or not) comes before it and its id passes `isCivId`. Otherwise the civ is `english`.
  - Each civ line gets exactly one issue, in the order the ticket fixes.
  - `textCiv` equals the parsed civ on every row, partial orders included, and on a raw template with a hole step line.
  - The formatter writes the civ line only for a non-English civ, before the `start` line.
  - Every shipped English build formats as its `start` line plus one `formatBuildStep` line per step.
  - The shipped templates' start-point text has no civ line, parsed or formatted.
  - The catalog's civ issue sits on the civ line on both `textToBuildOrder` paths.
  - The template mismatch issue is on the first `civ:` line, else line 1, and comes with the other issues.
  - A civ line in an `#if` block that the start point skips gives the start-point `paste` issue.
  - The worker handler and the CLI call the loader once, with the template's civ, and an Abbasid run finishes with a best text that starts with `civ: abbasid`.
- No acceptance spec was added or edited.

## Pre-existing tests edited

- `search-worker-handler.test.ts` `run` helper (used by every test in the file): `deps.data` is now a loader that records its argument and returns `ENGLISH` (`ABBASID` for `abbasid`); a `loads` field was added to `Run`. No assertion changed. Rule: Scope "Every existing test that passes a fixed `data` to these two functions ... passes a loader returning the same data instead, with its assertions unchanged". Every existing test there uses an English template, so the loader returns `ENGLISH` as before.
- `cli-run.test.ts` `run` helper: the third argument is a loader that records its argument and returns `options.data ?? (civ === 'abbasid' ? ABBASID : ENGLISH)`; a `loads` field was added to `Run`. No assertion changed. Same rule. The `game data` test still passes its custom data through `options.data`.
- `parse-text.test.ts` "drops civ, name and source": not edited, name and assertions kept.

## Doc claims

- format doc: "`civ` a `CivId`, `english` or `abbasid`; `english` is the default civ, which paste text with no civ line gets (see Paste format)." Backed by `model.ts:CivId`, `DEFAULT_CIV`, and `parse-text.ts:scanCivLines` (starts at `DEFAULT_CIV`).
- format doc Paste format: "An optional civ line, an optional `start` line, then one step per line." and "The civ line is `civ: <id>`: the token `civ:`, whitespace, then one civ id token ... text without one gets `english`." Backed by `parse-text.ts:lineKind`, `civLineProblem` and `scanCivLines`.
- "It must come before every line that is not blank or a `#` line, whether or not that line parses ... Blank, `#` comment and `#search` lines before it are allowed and keep their line numbers." Backed by `lineKind` (lexical) and `scanCivLines` (`sawContent`); line numbers are `index + 1` in `parseBuildOrderText`.
- "Only the first civ line can set the civ. A civ line is one whose first token is exactly `civ:`, so `civ:abbasid` (no space) is not a civ line; it fails as any unknown line does." Backed by `lineKind` (`tokens[0] === CIV_WORD`) and `civLineProblem` (`sawCivLine`).
- "`civ: english` written out is accepted, and `formatBuildOrderText` omits the line for an `english` order ... For any other civ it writes `civ: <id>` as the first line." Backed by `isCivId` accepting `english`, and `formatBuildOrderText` (`order.civ !== DEFAULT_CIV`, pushed before `start`).
- "A rejected civ line is a `syntax` issue on that line; when the first civ line is rejected the order's civ is `english`. Each civ line gets at most one issue, checked in this order:", followed by the four bulleted messages. Backed by `civLineProblem`'s order and messages, and `parseBuildOrderText` (`code: 'syntax'`, `line ${line}: ` prefix).
- "Validation then checks the order, its civ included, against the catalog it is given: a civ other than the catalog's is the catalog's `unknown-id` issue `civ: unknown civ "<id>"`, which `textToBuildOrder` places on the civ line (see Issues)." Backed by `schema.ts:orderObject` (civ check) and `toOrderIssue` (`head === 'civ'`, using the lines `textToBuildOrder` passes).
- "`formatBuildOrderText` emits it first, after the civ line when it writes one". Backed by `formatBuildOrderText`.
- Issues paragraph: "A civ-line `syntax` issue carries the civ line, and so does the catalog's `civ: unknown civ "<id>"` issue when the text has an accepted civ line, whether or not the rest parses." Backed by `parseBuildOrderText` (issue `line`), `toOrderIssue`, and `text-to-build.ts` passing `lines` on both paths.
- `unknown-id` row: "in paste the civ comes from the civ line, and a civ id that is not a `CivId` is a `syntax` issue on that line instead". Backed by `civLineProblem` (`unknown civ` syntax issue) and `scanCivLines`.
- search doc Templates: "A template names its civ with the paste text's `civ: <id>` line, under the same rule ... A template without an accepted civ line is English. The template's civ picks the game data the search runs on ..." Backed by `parseSearchTemplate` (`textCiv(text)`), `cli-run.ts` and `search-worker-handler.ts` (`loadData(textCiv(...))`), and `readLine` (civ line kept as a text node).
- search doc Templates: "The civ is read from the raw template, so a civ line inside an `#if` block counts even when a point skips the block. A point that skips it writes text with no civ line, which parses as English and so fails validation against non-English data: when the start point skips it, that is a `paste` issue; when another grid point skips it, that point is an `invalid` candidate." Backed by `textCiv(text)` on the raw text, `pasteIssues`, and `optimize.ts:187` (`invalidBreakdown` on a failed `textToBuildOrder`).
- search doc Issues `paste` row: "Also the template's civ differing from the search data's civ, `template civ "<template civ>" does not match the search data "<data civ>"`, on the first line whose first token is `civ:` (accepted or not) or else line 1; it is reported with the template's other issues". Backed by `template.ts:523-526` and `firstCivLine`.
- search doc The runner: "Once it has read the template, the runner loads the game data of the template's civ, and the page's search worker does the same ..." Backed by `cli-run.ts:43`, `search-worker-handler.ts:29`, `search.worker.ts` and `scripts/build-search.ts` (both pass `loadGameData`).
- README: "`search.worker.ts`: the Web Worker entry, which runs `handleSearchStart` with `loadGameData`, so each run loads the data of its template's civ." Backed by `search.worker.ts` and `search-worker-handler.ts:29`.
- Source comments:
  - `parse-text.ts` header: "Paste text <-> BuildOrder, with an optional first `civ: <id>` line naming the civ."
  - `lineKind`: "Lexical only, so a line that fails to parse, or a search-template step holding `{...}` holes, is still content."
  - `textCiv`: "The civ parseBuildOrderText puts on the order for this text, read without a full parse; DEFAULT_CIV when no civ line is accepted". True because both run `scanCivLines`.
  - `firstCivLine`: "The 1-based line of the first line whose first token is `civ:`, accepted or not, or undefined when there is none."
  - `parseBuildOrderText`: "an optional first `civ:` line then one step per line".
  - `formatBuildOrderText`: "a civ other than DEFAULT_CIV is written as a first `civ:` line, and English is omitted."
  - `model.ts` `BuildOrderLines`: "no civ means no accepted civ line".
  - `parseSearchTemplate`: "`data` gives the civ the template must have (its `textCiv`) and the catalog ...".
  - `runBuildSearch`: "on the data `loadData` gives for the template's civ".
  - `handleSearchStart`: "on the data `deps.data` gives for the template's civ".
- Test comments: `template.test.ts` "The start-point paste check rejects an expansion that loses or moves the civ line, so a parsed template keeps it first." and "templateOf runs the start-point paste check against English data, so the expansion already parses as English."; `parse-text.test.ts` "The formatter is a function of the order, so an equal re-parsed order formats to the same text."

## Pinned outputs

None. No test pins an engine value.

## Criteria notes

- Criterion 5, round trip: "formats to the same text" and "the result parses to the same order" have no assertion of their own. I deleted both, because no break could fail either one alone: `formatBuildOrderText` is a pure function of the order, which is already checked equal, and the explicit-`civ: english` text is pinned byte for byte. The test comment states this.
- Criterion 4, "the start-point expansion parses with civ `english`": `templateOf` runs the start-point paste check against English data as setup, so a separate `civ` assertion could not fail on its own line. I deleted it, and the comment says the setup covers it.
- Criterion 7, the "civ line kept first" check: a parsed Abbasid template cannot lose or move the civ line, because the start-point paste check would reject it. The test asserts that the template parses and that `lineMap[0]` points at template line 2.
- Criterion 8: both shipped templates are unmodified (`git diff --stat` shows no data file), and `examples.test.ts` is unchanged and passes.

## Mutation checks

Table built from `at df5145c3a3b0caecec4aad24abe7ebe3a58faaec acf6440ca96f933c`. The tip moved to `at e6d28b7eadb195371149baed14f2266961518286 acf6440ca96f933c` (a docs-only amend); the test hash is the same, so no item changed.

Breaks ran in the `mutate-SGS-260` scratch (`checkout.sh scratch ... mutate-SGS-260 sgs-260-civ-paste-line sgs-260-civ-paste-line`), provisioned with `bash .../bin/link-node-modules.sh .`. Each break ran `npx vitest run <test file>` through `run.sh`, then reset the file with `git checkout -- <file>` and confirmed `git diff --exit-code` was clean. Every reset printed clean. The driver is `/tmp/claude-1000/implementer-SGS-260/mut.py`, and its log is `final.log` beside it.

`tree-record.sh` on the task checkout before the scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After the scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match. The scratch was made twice, once before and once after a test-helper fix; both runs bracketed by the same record. The table is from the second run.

| item | break (file:line, change) | alternative substituted | failing assertion |
|---|---|---|---|
| lib/aoe4-build-order/parse-text.test.ts:86 | parse-text.ts:502 `if (false)` (formatter never writes the civ line) | civ line omitted for every civ | lib/aoe4-build-order/parse-text.test.ts:88 |
| claim lib/aoe4-build-order/parse-text.test.ts:86 same civ | parse-text.ts:406 order `civ: DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:88 |
| claim lib/aoe4-build-order/parse-text.test.ts:86 same start | parse-text.ts:505 `const start = undefined` | | lib/aoe4-build-order/parse-text.test.ts:88 |
| claim lib/aoe4-build-order/parse-text.test.ts:86 same steps | parse-text.ts:509 `order.steps.slice(0, -1)` | | lib/aoe4-build-order/parse-text.test.ts:88 |
| lib/aoe4-build-order/parse-text.test.ts:88 | parse-text.ts:507 `out.unshift(start)` (civ line after start) | | lib/aoe4-build-order/parse-text.test.ts:88 |
| lib/aoe4-build-order/parse-text.test.ts:91 | parse-text.ts:502 `if (true)` | civ line written for English too | lib/aoe4-build-order/parse-text.test.ts:93 |
| claim lib/aoe4-build-order/parse-text.test.ts:91 drops an explicit civ: english line | parse-text.ts:502 `if (true)` | | lib/aoe4-build-order/parse-text.test.ts:93 |
| lib/aoe4-build-order/parse-text.test.ts:93 | parse-text.ts:505 `const start = undefined` | | lib/aoe4-build-order/parse-text.test.ts:93 |
| lib/aoe4-build-order/parse-text.test.ts:141 | parse-text.ts:406 order `civ: DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:143 |
| claim lib/aoe4-build-order/parse-text.test.ts:141 sets the civ | parse-text.ts:406 order `civ: DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:143 |
| claim lib/aoe4-build-order/parse-text.test.ts:141 its line | parse-text.ts:352 `lines.civ` never set | | lib/aoe4-build-order/parse-text.test.ts:144 |
| claim lib/aoe4-build-order/parse-text.test.ts:141 other lines numbered as written | parse-text.ts:356 `line = index + 1 - (after civ line ? 1 : 0)` | civ line not counted in numbering | lib/aoe4-build-order/parse-text.test.ts:144 |
| lib/aoe4-build-order/parse-text.test.ts:143 | parse-text.ts:406 order `civ: DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:143 |
| lib/aoe4-build-order/parse-text.test.ts:144 | parse-text.ts:324 `scan.line = index` | 0-based line | lib/aoe4-build-order/parse-text.test.ts:144 |
| lib/aoe4-build-order/parse-text.test.ts:147 | parse-text.ts:309 scan starts at `'abbasid'` | | lib/aoe4-build-order/parse-text.test.ts:149 |
| claim lib/aoe4-build-order/parse-text.test.ts:147 gives english | parse-text.ts:309 scan starts at `'abbasid'` | | lib/aoe4-build-order/parse-text.test.ts:149 |
| claim lib/aoe4-build-order/parse-text.test.ts:147 no civ line | parse-text.ts:351-353 `lines.civ = civ.line` unconditionally | | lib/aoe4-build-order/parse-text.test.ts:150 |
| lib/aoe4-build-order/parse-text.test.ts:149 | parse-text.ts:309 scan starts at `'abbasid'` | | lib/aoe4-build-order/parse-text.test.ts:149 |
| lib/aoe4-build-order/parse-text.test.ts:150 | parse-text.ts:351-353 `lines.civ = civ.line` unconditionally | | lib/aoe4-build-order/parse-text.test.ts:150 |
| lib/aoe4-build-order/parse-text.test.ts:153 | parse-text.ts:305 `isCivId(x) && x !== DEFAULT_CIV` | explicit english rejected | lib/aoe4-build-order/parse-text.test.ts:155 |
| claim lib/aoe4-build-order/parse-text.test.ts:153 accepts | parse-text.ts:305 `isCivId(x) && x !== DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:155 |
| claim lib/aoe4-build-order/parse-text.test.ts:153 as the civ line | parse-text.ts:351 `lines.civ` set only when `civ.civ !== DEFAULT_CIV` | English line not recorded | lib/aoe4-build-order/parse-text.test.ts:156 |
| lib/aoe4-build-order/parse-text.test.ts:155 | parse-text.ts:305 `isCivId(x) && x !== DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:155 |
| lib/aoe4-build-order/parse-text.test.ts:156 | parse-text.ts:351 `lines.civ` set only when `civ.civ !== DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:156 |
| lib/aoe4-build-order/parse-text.test.ts:159 | parse-text.ts:314 `sawContent ||= kind !== 'civ'` | skipped lines count as content | lib/aoe4-build-order/parse-text.test.ts:161 |
| claim lib/aoe4-build-order/parse-text.test.ts:159 blank lines allowed | parse-text.ts:314 `... \|\| tokens.length === 0` | | lib/aoe4-build-order/parse-text.test.ts:161 |
| claim lib/aoe4-build-order/parse-text.test.ts:159 comment lines allowed | parse-text.ts:314 `... \|\| (# line and not #search)` | | lib/aoe4-build-order/parse-text.test.ts:161 |
| claim lib/aoe4-build-order/parse-text.test.ts:159 #search lines allowed | parse-text.ts:314 `... \|\| tokens[0] === '#search'` | | lib/aoe4-build-order/parse-text.test.ts:161 |
| claim lib/aoe4-build-order/parse-text.test.ts:159 keep their line numbers | parse-text.ts:324 `scan.line = index` | | lib/aoe4-build-order/parse-text.test.ts:162 |
| lib/aoe4-build-order/parse-text.test.ts:161 | parse-text.ts:314 `sawContent ||= kind !== 'civ'` | | lib/aoe4-build-order/parse-text.test.ts:161 |
| lib/aoe4-build-order/parse-text.test.ts:162 | parse-text.ts:356 renumber after the civ line | | lib/aoe4-build-order/parse-text.test.ts:162 |
| lib/aoe4-build-order/parse-text.test.ts:165 | parse-text.ts:293-295 duplicate check removed | second civ line wins | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 the civ | parse-text.ts:309 scan starts at `'abbasid'` (row absent) | | lib/aoe4-build-order/parse-text.test.ts:169 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 one syntax issue per bad civ line | parse-text.ts:299-301 no-id check removed (row no id) | | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row valid | parse-text.ts:406 order `civ: DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:169 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row explicit english | parse-text.ts:305 `isCivId(x) && x !== DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row absent | parse-text.ts:309 scan starts at `'abbasid'` | | lib/aoe4-build-order/parse-text.test.ts:169 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row after blank, comment and #search lines | parse-text.ts:314 `sawContent ||= kind !== 'civ'` | | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row unknown | parse-text.ts:305 `true ? undefined :` (any id accepted) | no id check | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row a prototype name | parse-text.ts:305 `tokens[1] in { english: 1, abbasid: 1 }` | `in` lookup | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row no id | parse-text.ts:299-301 no-id check removed | | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row an extra token | parse-text.ts:302-304 extra-token check removed | | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row after the start line | parse-text.ts:296-298 placement check removed | | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row after a step | parse-text.ts:314 content only when `tokens[0] === 'start'` | only the start line counts | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row after a line that fails syntax | parse-text.ts:314 content only for lines led by a start, action or trigger word | only lines that parse count | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row a duplicate after a valid first | parse-text.ts:293-295 duplicate check removed | second line wins | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row a valid second after an invalid first | parse-text.ts:319 `sawCivLine` set only on an accepted line | first valid line wins | lib/aoe4-build-order/parse-text.test.ts:168 |
| claim lib/aoe4-build-order/parse-text.test.ts:165 row glued civ:abbasid | parse-text.ts:283 `tokens[0].startsWith(CIV_WORD)` | prefix, not whole token | lib/aoe4-build-order/parse-text.test.ts:168 |
| lib/aoe4-build-order/parse-text.test.ts:168 | parse-text.ts:302-304 extra-token check removed | | lib/aoe4-build-order/parse-text.test.ts:168 |
| lib/aoe4-build-order/parse-text.test.ts:169 | parse-text.ts:309 scan starts at `'abbasid'` | | lib/aoe4-build-order/parse-text.test.ts:169 |
| lib/aoe4-build-order/parse-text.test.ts:176 | parse-text.ts:332 textCiv as substring search for `abbasid` | substring, not the civ-line rule | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 agrees with the parsed civ | parse-text.ts:406 order `civ: DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:178 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row valid | parse-text.ts:332 `return DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row explicit english | parse-text.ts:332 substring search | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row absent | parse-text.ts:332 substring search | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row after blank, comment and #search lines | parse-text.ts:332 `return DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row unknown | parse-text.ts:332 own scan returning the first civ line's token unchecked | unknown id returned | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row a prototype name | parse-text.ts:332 own scan returning the token unchecked | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row no id | parse-text.ts:332 substring search | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row an extra token | parse-text.ts:332 substring search | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row after the start line | parse-text.ts:332 first valid civ line, placement ignored | misplaced line's id returned | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row after a step | parse-text.ts:332 first valid civ line, placement ignored | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row after a line that fails syntax | parse-text.ts:332 content counted only when the line parses | skips lines that do not parse | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row a duplicate after a valid first | parse-text.ts:332 last valid civ line | second civ line's id returned | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row a valid second after an invalid first | parse-text.ts:332 last valid civ line | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row glued civ:abbasid | parse-text.ts:332 substring search | | lib/aoe4-build-order/parse-text.test.ts:177 |
| claim lib/aoe4-build-order/parse-text.test.ts:176 row a hole step line before the civ line | parse-text.ts:332 lines holding `{` treated as skipped | | lib/aoe4-build-order/parse-text.test.ts:177 |
| lib/aoe4-build-order/parse-text.test.ts:177 | parse-text.ts:332 `return DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:177 |
| lib/aoe4-build-order/parse-text.test.ts:178 | parse-text.ts:406 order `civ: DEFAULT_CIV` | | lib/aoe4-build-order/parse-text.test.ts:178 |
| lib/aoe4-build-order/parse-text.test.ts:787 | parse-text.ts:507 `out.unshift(start)` | civ line after start | lib/aoe4-build-order/parse-text.test.ts:789 |
| claim lib/aoe4-build-order/parse-text.test.ts:787 writes a civ: line | parse-text.ts:502 `if (false)` | | lib/aoe4-build-order/parse-text.test.ts:789 |
| claim lib/aoe4-build-order/parse-text.test.ts:787 first, before the start line | parse-text.ts:507 `out.unshift(start)` | | lib/aoe4-build-order/parse-text.test.ts:789 |
| lib/aoe4-build-order/parse-text.test.ts:789 | parse-text.ts:502 `if (false)` | | lib/aoe4-build-order/parse-text.test.ts:789 |
| lib/aoe4-build-order/parse-text.test.ts:792 | parse-text.ts:502 `if (true)` | civ line for English | lib/aoe4-build-order/parse-text.test.ts:798 |
| claim lib/aoe4-build-order/parse-text.test.ts:792 every shipped English build | builds.ts:17 `return []` | | lib/aoe4-build-order/parse-text.test.ts:794 |
| claim lib/aoe4-build-order/parse-text.test.ts:792 its start line | parse-text.ts:505 `const start = undefined` | | lib/aoe4-build-order/parse-text.test.ts:798 |
| claim lib/aoe4-build-order/parse-text.test.ts:792 one formatBuildStep line per step | parse-text.ts:509 `order.steps.slice(0, -1)` | | lib/aoe4-build-order/parse-text.test.ts:799 |
| lib/aoe4-build-order/parse-text.test.ts:794 | builds.ts:17 `return []` | | lib/aoe4-build-order/parse-text.test.ts:794 |
| lib/aoe4-build-order/parse-text.test.ts:799 | parse-text.ts:509 `order.steps.slice(0, -1)` | | lib/aoe4-build-order/parse-text.test.ts:799 |
| lib/aoe4-build-order/search/template.test.ts:439 | template.ts:524 `if (false)` (no mismatch check) | | lib/aoe4-build-order/search/template.test.ts:439 |
| claim lib/aoe4-build-order/search/template.test.ts:439 row Abbasid template vs English data, on the civ line | template.ts:524 `if (false)` | | lib/aoe4-build-order/search/template.test.ts:439 |
| claim lib/aoe4-build-order/search/template.test.ts:439 row English template vs Abbasid data, on line 1 | template.ts:524 `if (false)` | | lib/aoe4-build-order/search/template.test.ts:439 |
| claim lib/aoe4-build-order/search/template.test.ts:439 row unknown first civ line vs Abbasid data, on that line | template.ts:525 line only for an accepted civ line, else 1 | accepted line, not first `civ:` line | lib/aoe4-build-order/search/template.test.ts:439 |
| lib/aoe4-build-order/search/template.test.ts:442 | template.ts:524 check only when `state.issues.length === 0` | mismatch hidden by other issues | lib/aoe4-build-order/search/template.test.ts:444 |
| lib/aoe4-build-order/search/template.test.ts:444 | template.ts:524 `if (false)` | | lib/aoe4-build-order/search/template.test.ts:444 |
| lib/aoe4-build-order/search/template.test.ts:451 | template.ts:524 `civ === data.civ` | | lib/aoe4-build-order/search/template.test.ts:453 |
| claim lib/aoe4-build-order/search/template.test.ts:451 parses with Abbasid data | template.ts:524 `civ === data.civ` | | lib/aoe4-build-order/search/template.test.ts:453 |
| claim lib/aoe4-build-order/search/template.test.ts:451 civ line mapped to its template line | template.ts:569 `lineMap.push(node.line + 1)` | | lib/aoe4-build-order/search/template.test.ts:455 |
| lib/aoe4-build-order/search/template.test.ts:453 | template.ts:524 `civ === data.civ` | | lib/aoe4-build-order/search/template.test.ts:453 |
| lib/aoe4-build-order/search/template.test.ts:455 | template.ts:569 `lineMap.push(node.line + 1)` | | lib/aoe4-build-order/search/template.test.ts:455 |
| lib/aoe4-build-order/search/template.test.ts:458 | template.ts:523 template civ read from the start-point expansion | civ from the expansion, not the raw text | lib/aoe4-build-order/search/template.test.ts:460 |
| claim lib/aoe4-build-order/search/template.test.ts:458 fails with a paste issue | template.ts:523 civ from the start-point expansion | | lib/aoe4-build-order/search/template.test.ts:460 |
| lib/aoe4-build-order/search/template.test.ts:460 | template.ts:523 civ from the start-point expansion | | lib/aoe4-build-order/search/template.test.ts:460 |
| lib/aoe4-build-order/search/template.test.ts:465 | both shipped `.search.txt` files renamed to `.bak` | | lib/aoe4-build-order/search/template.test.ts:466 |
| lib/aoe4-build-order/search/template.test.ts:466 | both shipped `.search.txt` files renamed to `.bak` | | lib/aoe4-build-order/search/template.test.ts:466 |
| lib/aoe4-build-order/search/template.test.ts:470 | parse-text.ts:502 `if (true)` | | lib/aoe4-build-order/search/template.test.ts:477 |
| claim lib/aoe4-build-order/search/template.test.ts:470 no civ line, parsed | parse-text.ts:351-353 `lines.civ = civ.line` unconditionally | | lib/aoe4-build-order/search/template.test.ts:476 |
| claim lib/aoe4-build-order/search/template.test.ts:470 no civ line, formatted | parse-text.ts:502 `if (true)` | | lib/aoe4-build-order/search/template.test.ts:477 |
| lib/aoe4-build-order/search/template.test.ts:476 | parse-text.ts:351-353 `lines.civ = civ.line` unconditionally | | lib/aoe4-build-order/search/template.test.ts:476 |
| lib/aoe4-build-order/search/template.test.ts:477 | parse-text.ts:502 `if (true)` | | lib/aoe4-build-order/search/template.test.ts:477 |
| lib/aoe4-build-order/text-to-build.test.ts:122 | schema.ts:641 civ mapping removed | | lib/aoe4-build-order/text-to-build.test.ts:123 |
| claim lib/aoe4-build-order/text-to-build.test.ts:122 on the civ line when the rest parses | schema.ts:641 civ mapping removed | | lib/aoe4-build-order/text-to-build.test.ts:123 |
| lib/aoe4-build-order/text-to-build.test.ts:123 | schema.ts:641 civ mapping removed | | lib/aoe4-build-order/text-to-build.test.ts:123 |
| lib/aoe4-build-order/text-to-build.test.ts:126 | schema.ts:641 removed, and text-to-build.ts:33 maps the civ issue on the parsed path only | mapping only on the parsed path | lib/aoe4-build-order/text-to-build.test.ts:129 |
| claim lib/aoe4-build-order/text-to-build.test.ts:126 while another line fails to parse | same as above | | lib/aoe4-build-order/text-to-build.test.ts:129 |
| lib/aoe4-build-order/text-to-build.test.ts:129 | schema.ts:641 civ mapping removed | | lib/aoe4-build-order/text-to-build.test.ts:129 |
| lib/aoe4-build-order/text-to-build.test.ts:132 | schema.ts:546 `civ === 'english'` | catalog accepts only English | lib/aoe4-build-order/text-to-build.test.ts:133 |
| claim lib/aoe4-build-order/text-to-build.test.ts:132 no civ issue against the Abbasid catalog | schema.ts:546 `civ === 'english'` | | lib/aoe4-build-order/text-to-build.test.ts:133 |
| lib/aoe4-build-order/text-to-build.test.ts:133 | schema.ts:546 `civ === 'english'` | | lib/aoe4-build-order/text-to-build.test.ts:133 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:132 | search-worker-handler.ts:29 `loadData('english')` | fixed english | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:132 row civ: abbasid | search-worker-handler.ts:29 `loadData('english')` | fixed english | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:132 row no civ line | search-worker-handler.ts:29 loader called twice | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:132 row an unknown civ id | search-worker-handler.ts:29 raw `civ:` token passed (no `textCiv`) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:135 | search-worker-handler.ts:29 `loadData('english')` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:137 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:135 finishes | search-worker-handler.ts:53 `throw` in place of the `done` post | | components/apps/aoe4-build-order/search-worker-handler.test.ts:137 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:135 on the Abbasid data | search-worker-handler.ts:29 `loadData('english')` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:137 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:135 with candidates | search-worker-handler.ts:18 `insertBest` always returns early | | components/apps/aoe4-build-order/search-worker-handler.test.ts:139 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:135 best text starts with the civ line | search-worker-handler.ts:24 row text with the `civ:` line stripped | | components/apps/aoe4-build-order/search-worker-handler.test.ts:140 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:137 | search-worker-handler.ts:53 `throw` in place of the `done` post | | components/apps/aoe4-build-order/search-worker-handler.test.ts:137 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:139 | search-worker-handler.ts:18 `insertBest` always returns early | | components/apps/aoe4-build-order/search-worker-handler.test.ts:139 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:140 | search-worker-handler.ts:24 row text with the `civ:` line stripped | | components/apps/aoe4-build-order/search-worker-handler.test.ts:140 |
| lib/aoe4-build-order/search/cli-run.test.ts:218 | cli-run.ts:43 `loadData('english')` | fixed english | lib/aoe4-build-order/search/cli-run.test.ts:218 |
| claim lib/aoe4-build-order/search/cli-run.test.ts:218 row civ: abbasid | cli-run.ts:43 `loadData('english')` | fixed english | lib/aoe4-build-order/search/cli-run.test.ts:218 |
| claim lib/aoe4-build-order/search/cli-run.test.ts:218 row no civ line | cli-run.ts:43 loader called twice | | lib/aoe4-build-order/search/cli-run.test.ts:218 |
| claim lib/aoe4-build-order/search/cli-run.test.ts:218 row an unknown civ id | cli-run.ts:43 raw `civ:` token passed (no `textCiv`) | | lib/aoe4-build-order/search/cli-run.test.ts:218 |
| lib/aoe4-build-order/search/cli-run.test.ts:221 | cli-run.ts:43 `loadData('english')` | | lib/aoe4-build-order/search/cli-run.test.ts:223 |
| claim lib/aoe4-build-order/search/cli-run.test.ts:221 searches on the Abbasid data | cli-run.ts:43 `loadData('english')` | | lib/aoe4-build-order/search/cli-run.test.ts:223 |
| claim lib/aoe4-build-order/search/cli-run.test.ts:221 prints a best build that starts with the civ line | cli-format.ts:135 best text with the `civ:` line stripped | | lib/aoe4-build-order/search/cli-run.test.ts:224 |
| lib/aoe4-build-order/search/cli-run.test.ts:223 | cli-run.ts:60 `return EXIT.noBest` without `--save` | | lib/aoe4-build-order/search/cli-run.test.ts:223 |
| lib/aoe4-build-order/search/cli-run.test.ts:224 | cli-format.ts:135 best text with the `civ:` line stripped | | lib/aoe4-build-order/search/cli-run.test.ts:224 |

The `if (build.start !== undefined) expect(lines[0]).toMatch(/^start /)` at `parse-text.test.ts:798` is not in the `mutation-items.sh` listing. It is checked by the claim rows of `parse-text.test.ts:792` above (break `parse-text.ts:502 if (true)` fails at :798).

## Codegen, build, lint

- codegen: not set in REPO.md.
- build (`link-node-modules.sh . && npx next build`): passed at the final code (the last amend changed docs only).
- lint (`npx tsc --noEmit && npm run lint:dup`): 0 type errors and 0 clones in both jscpd configs.
- Every stage ran. No acceptance spec was added or edited.
- `git diff --stat origin/main` lists only the 16 intended files; no lockfile, cache or untouched-file reformatting.

## Invariant check

- A1 (game numbers only from versioned data): upheld. No number was added; the civ picks which data `loadGameData` loads.
- A3 (same build and data give the same timings): upheld. The scan is deterministic. The search runs on the data the template's civ picks, with the same seed and budget rules.
- A2 and S3: not touched. The civ scan is linear in the text, and the existing long-input timing tests pass.

## Unverified assumptions added

None. No test fakes an external behavior. The loaders in the tests return the real `ENGLISH` and `ABBASID` data.

## Defects fixed in code this ticket adds or changes

None beyond the ticket's own scope.

## Out-of-scope findings

- `mutbatch.py` and `mutdrive.py` sit at the state-dir root (`$FACTORY_DIR`), outside `worktreeRoot`. They are left-over scratch scripts from an earlier mutation run (they name `mutate-SGS-229`), and the state commit tracks them unless they are ignored. Many `*.log` files and a `mutate-run.sh` sit in `worktrees/` too. I did not touch them.
- `lib/aoe4-build-order/README.md:33` and `:157` still describe `englishCatalog` for the routes. That is SGS-259's catalog-per-civ change, not this one.

## Verdict
verdict: needs_review
tip: e6d28b7eadb195371149baed14f2266961518286
