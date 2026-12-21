# SGS-260 review 6

- Ticket: `tickets/SGS-260-civ-paste-line.md` (Feature, risk high). First review, full branch.
- Branch `sgs-260-civ-paste-line`, tip `e6d28b7eadb195371149baed14f2266961518286`, base `origin/main`. One commit, 16 files.
- Scratch: `worktrees/review-sgs-260-civ-paste-line` (removed after this report).

## Blocking findings

None.

## Acceptance criteria

1. pass. `parse-text.test.ts:141` (`civ: 1, start: 2, steps: [4]`), `:147` (english, no `civ` key), `:153` (explicit `civ: english` accepted, `lines.civ` 1), `:159` (blank, `#` and `#search` lines before it keep their numbers, `civ: 4`).
2. pass. The `CIV_CASES` table (`parse-text.test.ts:122-137`, run at `:165`) has every listed failure with its exact message and `line N:` prefix, plus the resulting civ. The `constructor` row fails an `in`/object lookup, the duplicate rows fail "second wins", and the `fly` row fails "count only parsed lines". The implementer's record has a matching break for each. The no-id and extra-token wording (`expected a civ id, got end of line`, `unexpected token '<t>'`) reuses the parser's `quote` style.
3. pass. `parse-text.test.ts:176` runs `CIV_CASES` plus the hole-step template row and asserts `textCiv` equals both the expected civ and the parsed or partial civ. Agreement holds by construction: both call `scanCivLines(textLineTokens(text))`.
4. pass. `:787` pins `civ: abbasid\nstart -> sheep\npause tc`. `:792` loops over the shipped English builds (asserting a non-empty list first) and compares each against `start` plus `formatBuildStep` per step. `template.test.ts:465/470` asserts at least one shipped template exists, then for each one checks no `lines.civ` and no formatted `civ:` line. The civ-english half rests on `templateOf` running the English paste check (`search/test-helpers.ts:6`); the test comment says so.
5. pass. `parse-text.test.ts:86` checks the whole re-parsed Abbasid order with `toStrictEqual`, and `:91` pins the dropped `civ: english` text byte for byte. The implementer deleted "formats to the same text" as a separate assertion. That holds: `formatBuildOrderText` is a pure function of the order, and the order is already checked equal.
6. pass. `text-to-build.test.ts:122` (parsed path), `:126` (partial path, with the `fly` syntax issue sorted after it), `:132` (Abbasid catalog, no civ issue). English-on-English is covered by the existing tests, which are unchanged and pass.
7. pass. `template.test.ts:439` table: Abbasid template on English data (civ line 2), English template on Abbasid data (line 1), and `civ: french` on Abbasid data (line 2, naming `english`), each with exactly one issue. `:442` reports it together with the directive issue. The exact-list assertions rule out a doubled issue, and the paste check cannot run once an issue exists (`template.ts:527`). `:451` checks that the template parses with Abbasid data and that `lineMap[0] === 2`. If the start-point check had lost or moved the civ line, `ok` would be false. `:458` checks the skipped-`#if` case: `at start point: civ: unknown civ "english"`.
8. pass. `git diff --name-only` lists no `data/` file, `examples.test.ts` is unchanged, and the search test files pass (I ran them).
9. pass. `search-worker-handler.test.ts:132` and `cli-run.test.ts:218` are loader-recording tables (abbasid, none, french giving english). `:135` and `:221` check that the Abbasid run finishes with candidates and a best text matching `^civ: abbasid\nstart `. The `loadData('english')` break is in the record for both.
10. pass. Every new sentence in the format doc, the search doc and `lib/aoe4-build-order/README.md:130`, and every comment the implementer lists, was read against the code. Placement, first-line-only, omission for English, the three messages, and which issues carry `line` all match `parse-text.ts:270-340`, `schema.ts:641` and `template.ts:523-526`. The `invalid`-candidate claim matches `optimize.ts:187`. No remaining sentence says paste is always English or that the runners load English. The `english.json` diagram line at `docs/aoe4-build-order-format.md:266` is left to the catalog-per-civ ticket, as Scope says. No counts or times were added.
11. pass. See Invariants.

## Invariants touched

- A1 (game numbers from versioned data): holds. No numeric literal was added; the civ only chooses which `loadGameData` file loads.
- A3 (determinism): holds. The scan is pure and linear, and the search keeps its seed and budget handling.
- A2, S3: not affected. The civ scan is one linear pass over text that `textChars` already bounds on the paste path; the existing long-input tests pass.
- S1: holds. The worker handler imports only from `lib/aoe4-build-order`.

## Contract checks

- Names match design M18 Contracts: `textCiv(text): CivId`, `BuildOrderLines.civ?: number`, the three issue messages, and the mismatch message `template civ "<a>" does not match the search data "<b>"`. The ticket changes the `handleSearchStart` `deps.data` and `runBuildSearch` third-parameter signatures, overriding the design's "unchanged signatures"; the diff follows the ticket. `SearchForm`, `SearchWorkerRequest` and `searchFormLines` are unchanged.
- Out of scope respected: the diff touches no page, `CivSelect`, routes, `civ-catalog.ts`, OpenAPI, fixture or shipped template.
- No open question was answered with an invented constant.
- Pre-existing tests edited: only the `run` helpers of `search-worker-handler.test.ts` and `cli-run.test.ts`, which now pass a loader that returns the same data. That is the ticket's stated rule, and no assertion changed. The "drops civ, name and source" test is untouched.
- Mutation record: `mutation-items.sh check` exited 0 over `origin/main` with `SGS-260-implementer-5.md`. The record's table was built at `df5145c`. `git diff df5145c e6d28b7` touches only the two docs, so no break was run against code that later changed. I read the claim rows for every test name and found each claim backed by a break that fails on the assertion checking it. No acceptance-test report exists yet, so no `--skip-hash` was needed.

## Linter

`npx tsc --noEmit && npm run lint:dup` reported 0 type errors and 0 clones in both jscpd configs.

## Review bot

`reviewBot.cli` and `rulesFile` are empty, so this section was skipped.

## Non-blocking notes

- `schema.ts:641` departs from Scope. The ticket puts the `unknown civ` line mapping in `text-to-build.ts`; the implementer put it in `toOrderIssue`, beside the existing `start` and step line mapping. The behavior is the one criterion 6 asks for on both paths. The JSON route passes no `lines`, so its issue is unchanged. I accept this; the implementer's report states and justifies it.
- `parse-text.test.ts:153-156` parses the same text twice (`parseBuildOrderText`, then `parsedOrPartial`). One `parseBuildOrderText` result with an `ok` narrowing would read more simply.
- `parse-text.test.ts:141` and `:159` share one shape (parse, civ, `lines`) and could be two rows of a table. At two blocks this is under the three-block rule.
- `parse-text.test.ts:798` checks the first line only against `/^start /`, not against the formatted start. The dropped-start break still fails it.
- Probes run in the scratch, none a defect:
  - `\r\n` and tab separators parse the civ.
  - `civ: ABBASID` gives `unknown civ "ABBASID"` (ids are case-sensitive, as the doc implies).
  - `civ: abbasid # x` gives `unexpected token '#'`, consistent with step lines.
  - A `#repeat` holding the civ line is rejected at the start point.
- Out of scope (from the implementer report): stray `mutbatch.py` and `mutdrive.py` at the `$FACTORY_DIR` root, and logs under `worktrees/`.

## Coverage

- Read in full: every changed file (source, tests, docs, README), plus the context `schema.ts:600-660`, `text-to-build.ts`, `optimize.ts:175-200` and `search/test-helpers.ts`.
- Callers checked by grep: `parseSearchTemplate`, `textCiv`, `handleSearchStart`, `runBuildSearch` and `checkBuildOrder`. No missed caller.
- Commands I ran:
  - the 12 touched or related test files (738 passed);
  - `commands.lint`;
  - `npx next build` (passed);
  - one probe script.
- UI inspection did not run: the diff changes no rendered UI. The worker entry and handler are not markup or styles. For the same reason, the REPO.md "load each touched page" step had nothing to load.
- REPO.md Review checklist: I applied "Every diff" (build) and the "AoE4 build order" section. No helper or constant is copied: `CIV_WORD` is new, and `quote`, `shortText` and `isCivId` are imported. No engine rule changed. The section's UI items do not apply.
- LSP: not available.

## Verdict
verdict: APPROVE
tip: e6d28b7eadb195371149baed14f2266961518286
