# SGS-249 review 8

- Branch `sgs-249-build-search-cli`, tip `59894c8def05f3b3a584f7b39ec0ea14ef87f89a`, base `origin/main`. Full review after Rework 1 (no earlier gate passed). I also checked the delta `981f5e86..59894c8` against each Required fix of review 6.
- Scratch: `worktrees/review-sgs-249-build-search-cli`. I ran these there: `npx tsc --noEmit` (clean), `npm run lint:dup` (0 clones), `npx vitest run lib/aoe4-build-order/search/` (6 files, 326 tests pass) and `npx next build` (succeeds).
- I ran `mutation-items.sh` over `origin/main..HEAD`. It printed `at 59894c8def05f3b3a584f7b39ec0ea14ef87f89a ff783280f593a525`, which equals the hash quoted in implementer-7's Mutation checks. No acceptance-test report exists for this ticket, so I checked the rows one by one against implementer-5 and implementer-7.
- I ran an argument probe (`node --import tsx` on a scratch script that calls `parseCliArguments`). It covered a fractional or huge `--seed`, a non-integer or huge `--budget`, `--budget 0`, a `--save` name of 100 or 101 characters after trimming, an empty `--save` name, a repeated `--save`, three positionals, no positional, a seed error together with a budget error, `--site /`, `--seed -0` and `--save -x`. Every result matches the ticket and the doc: the messages are the same as before the rework, the trimmed length is what gets counted, and the first error in schema order is the one reported.

## Rework 1 Required fixes

1. `BUDGET_RANGE` removed - landed. `template.ts:72` adds `export const BUDGET_LIMITS = LIMITS.budget`, and `cli-format.ts:7,19,30` imports and uses it. The message is still `--budget must be 1..20000, got N` (probe: `got 0`).
2. Copied `parseInteger` removed - landed. `template.ts:81` exports `INTEGER`, which `cli-format.ts:16` uses (see the note on `Number.isSafeInteger`).
3. zod schema - landed. The token loop (`cli-format.ts:51-74`) only collects raw strings, apart from the `unknown flag` and `needs a value` returns. `optionsSchema` (`:27-37`) validates the seed, the budget in `BUDGET_LIMITS`, the trimmed `save.name` (non-blank, at most `SAVED_NAME_MAX_CHARS`), the site (trailing slashes dropped) and exactly one positional. `CliOptions` is `z.infer` (`:39`), and the first issue maps to `{ ok: false, message }` (`:76`).
4. Temp dir lifecycle - landed. `cli-run.test.ts:376-383` creates the directory in `beforeAll` and removes it in `afterAll` with `rmSync(directory, { recursive: true, force: true })`.
5. Claim rows for `:163`, `:183` and `:201` - landed in implementer-7 (they fail `:165`, `:187` and `:204`).
6. The `node --import tsx` spawn is kept, and criterion 11 is restated to match - landed.

## Blocking findings

1. `lib/aoe4-build-order/search/cli-format.ts:13-76` and `cli-run.test.ts:160, :343, :387, :393` - test - the mutation record has no valid row for several items of the rewritten parser and the moved entry-point tests.
   - The rework rewrote `parseCliArguments`. Implementer-5's breaks for these items were run against the old parser code (`cli-format.ts:26`, `:54`, `:70`, `:74`), so under the review contract they no longer match: the code they were run against changed after they were recorded. Implementer-7 re-ran only part of the parser rows.
   - The items left without a valid row:
     - `cli-run.test.ts:160` (rows `--budget 1` and `--budget 20000` accepted). Implementer-5's break was `> max` -> `>= max` on the removed code. No implementer-7 row fails `:160`.
     - `cli-run.test.ts:343` and the `:341` claim "exits 0". Implementer-5's break was the old `cli-format.ts:54` "always consumes" change. Implementer-7's "always consumes" row lists only `cli-format.test.ts:50` as failing.
     - `cli-run.test.ts:387`, a test item that claims "exits 0", "prints the best build on stdout" and "through the script". `cli-run.test.ts:393`, a test item that claims "exits 2 for a missing path". Their claim rows exist only in implementer-5, at the old lines `:380` and `:386`. Those lines are now the `afterAll` close and a blank line. Implementer-7 re-ran only the assertion items `:389`, `:390`, `:396` and `:397`.
     - These parser table rows have no break against the new code:
       - in `cli-format.test.ts:36-49`: `the template path alone`, `--seed`, `a negative --seed`, `--budget at the lower bound`, `--budget at the upper bound`, `--quiet`, `--save with no name at the end`, `--site`;
       - in `cli-format.test.ts:53-68`: `no positional`, `only flags`, `--seed followed by a flag`, `a fractional --seed`, `a --seed with trailing letters` (implementer-5's `parseInt` rejected-alternative break ran against the removed `parseInteger`);
       - in `cli-run.test.ts:135-146`: `no positional`, `--seed with no value`, `a non-integer --seed`, `--budget with no value`, `a non-integer --budget`.
   - Implementer-7 says it re-ran "all parser rows", but its table does not show these.
   - Why it matters: under the review contract, an item or row with no failing break recorded against the current code is a blocking `test` finding. The `12abc` row shows the risk. In the new `integerText`, dropping `INTEGER.test` no longer fails it, because `Number('12abc')` is NaN. Only a working `parseInt` alternative fails it, and nobody has run that against the zod refine.
   - Direction: no code change. In the next implementer report's Mutation checks, run a break against the current parser for each item and row listed above, and record it with the failing `file:line` of that item's own assertion. Possible breaks:
     - `:160`: `.max(BUDGET_LIMITS.max - 1` and `.min(BUDGET_LIMITS.min + 1`.
     - `:343`: `name: hasValue ? next : null` -> `next ?? null` with `--site http://site/`, where the site is taken as the name.
     - `--seed` trailing letters: the refine becomes `Number.isSafeInteger(Number.parseInt(text, 10))`.
     - `the template path alone`: `templatePath: positionals[0].toUpperCase()`.
     - `:387` and `:393`: the `build-search.ts` breaks already listed for `:389`, `:390` and `:396`, recorded as claim rows on `:387` and `:393`.

## Acceptance criteria

1. Arguments - pass on the code. `cli-format.test.ts:35-71` covers valid input, including `--save` absent, bare, named, followed by a flag and followed by a plain token. `cli-run.test.ts:135-161` makes each usage error its own row with exit 2 and covers the budget bounds. My probe confirms the zod parser gives the same messages. The record gaps for these rows are finding 1.
2. Template file - pass. `cli-run.test.ts:171-181`: exit 2, the path in the message, no search and no fetch, through the injected reader.
3. Template issues - pass. `cli-run.test.ts:183-190`: lines 2 and 4, exit 1, no search.
4. (respec 1) Game data - pass. `cli-run.test.ts:193-210`: with the unmodified data the run exits 1. With the injected data it searches, prints the `zzhut` build and posts `zzhut` steps. `cli-run.ts:235,241,253` uses only the `data` parameter, and `scripts/build-search.ts:13` is the only caller of `loadGameData`.
5. (respec 1) Output - pass. `cli-run.test.ts:214-259` checks the lines in order with index, phase, holes and rejection kind, the lines written before `searchBuilds` returns, `--quiet` dropping the log but keeping the summary, and the summary terms. `cli-format.test.ts:111-126` checks each age, including one not reached.
6. Determinism - pass. `cli-run.test.ts:266-286`.
7. No best - pass. `cli-run.test.ts:289-302`: exit 3, `stall: 3` then `invalid: 1`, no best text, no fetch.
8. `--save` request - pass. `cli-run.test.ts:304-338`.
9. `--save` reply - pass. `cli-run.test.ts:340-363` covers the 201 success, and exit 4 after the summary for 200, 400, 413, 429 with `Retry-After`, 503, a 201 without `editSecret` and a rejected fetch.
10. Exit 0 requires a best and a successful save - pass (`cli-run.test.ts:355-369`).
11. (rework 1) Entry point - pass. `cli-run.test.ts:385` spawns `node --import tsx scripts/build-search.ts`. The test at `:387` sees exit 0 and the best text on stdout, and the one at `:393` sees exit 2 with the missing path. Both set 60 s timeouts. The installed-binary run is the owner's check, as the criterion now says. The record gap for the two test items is finding 1.
12. tsc, lint:dup, tables, existing tests - pass. tsc and lint:dup are clean (tsc includes `scripts/build-search.ts`). The cases are `it.each` tables. No pre-existing test is edited: `template.ts` changes only two `export` keywords, and both test files are new on this branch.
13. Docs - pass. `docs/aoe4-build-order-search.md` did not change in the rework. I re-checked the runner section against the zod parser: the flags, the 1..20000 budget, the 100-character explicit-name usage error, the site default and slash drop, and exit codes 0 to 4. I spot-checked the optimizer facts against `optimize.ts:39,120,35`, `random.ts:1` and the defaults at `template.ts:71-74,474-476`. The `ARCHITECTURE.md` `scripts/` row and the new search row, the `lib/aoe4-build-order/README.md` module map and `README.md` are as review 6 found them, and all are true.
14. No INVARIANTS.md regressions - pass (below).

## Invariants

- A1 holds. The runner has no game numbers. The name cap is the imported `SAVED_NAME_MAX_CHARS`, and the budget bounds now have one source (`LIMITS.budget`, exported as `BUDGET_LIMITS`).
- A2 is not touched.
- A3 holds. `cli-format.ts` and `cli-run.ts` have no clock and no randomness, and the seed goes through `SearchOptions.seed`.
- S3 holds. `--budget` is checked against `BUDGET_LIMITS` (1..20000) in `optionsSchema` before `runBuildSearch` calls `searchBuilds`.
- S1 and S2 do not apply: no page or component is touched.

## Spec checklist

- Contracts: the named-builds route path, the body shape and the `CreateNamedBuildResponse` keys match CONTEXT.md Key surfaces and the openapi contract (unchanged). The new names (`runBuildSearch`, `parseCliArguments`, `BUDGET_LIMITS`, `INTEGER`) do not conflict with a Key surface.
- Scope: nothing out of scope is implemented. No `golang/` change, and no route, openapi or saved-record change.
- Open questions: none is answered with an invented constant. The site default and the exit codes come from the ticket and the design.
- Naming: `BUDGET_LIMITS` and `EXIT` state intent, and there are no dead enum values.
- A1 to A3: as above.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`, so there are no bot findings.

## UI inspection

Not run: the diff changes no UI that renders in a browser.

## Non-blocking notes

- `cli-format.ts:16`: `INTEGER` is now shared, but the `&& Number.isSafeInteger(Number(text))` half of the integer rule is still written again beside it. The same check appears in `template.ts:136` (`integer`) and `template.ts:200`. Review 6's direction allowed exporting `INTEGER` alone, so this is not blocking. A shared `isIntegerText(text)` in `template.ts` would leave one rule.
- `cli-format.ts:21-25`: `saveNameSchema` follows the name schema in `build-sets.ts:28-32` (trim, `min(1)`, `max(SAVED_NAME_MAX_CHARS)` with the `N characters, more than 100` message), with CLI-specific messages. That matches the sibling convention. Only the cap is shared, and it is imported, so it cannot drift.
- `cli-format.ts:45`: the `collected` record type is declared by hand. `z.input<typeof optionsSchema>` would infer it.
- Carried from review 6 and still present: `scripts/build-search.ts:13` loads the data outside the rejection handler, so a data-load throw exits 1, not the 70 the doc states for unexpected errors. `process.exit(code)` right after `stdout.write` could truncate piped output on macOS. `isCreatedBody` mirrors `isCreateResponse` in `components/apps/aoe4-build-order/named-build-client.ts`. A single-dash token counts as a positional.

## Coverage

- Files reviewed: every file in `origin/main...HEAD` (`ARCHITECTURE.md`, `README.md`, `docs/aoe4-build-order-search.md`, `lib/aoe4-build-order/README.md`, `search/cli-format.ts`, `search/cli-run.ts`, `search/template.ts`, both test files, `scripts/build-search.ts`, `package.json`; for `package-lock.json`, its rework delta is empty), with the full rework delta `981f5e86..59894c8`.
- Read for context: `search/optimize.ts`, `search/score.ts`, `search/random.ts`, `saved-builds.ts`, `build-sets.ts` (the zod name schema sibling), and the other zod users in `lib/aoe4-build-order/`.
- Mutation record: the hash matches, and I checked the rows one by one against implementer-5 and implementer-7. The gaps are finding 1.
- REPO.md review checklist: "Every diff" - `next build` run. No page is touched, so I loaded none. "AoE4 build order" - review 6's copied-constant and copied-helper findings are fixed. One partial overlap remains (the safe-integer note). No engine rule or UI change. The other sections do not apply.
- Not reviewable here: `npm run build-search` through the tsx binary (the sandbox refuses its socket) and the live-site POST. Both are the ticket's owner checks.

## Required fixes

- [ ] lib/aoe4-build-order/search/cli-run.test.ts:160 - no code change. In the next implementer report's Mutation checks, run a break against the current zod parser and record a row with the item's own failing assertion for each of these: `cli-run.test.ts:160` (e.g. `.max(BUDGET_LIMITS.max - 1` and `.min(BUDGET_LIMITS.min + 1`); `cli-run.test.ts:343` and the `:341` claim "exits 0"; the test items `cli-run.test.ts:387` (claims: exits 0, best build on stdout, through the script) and `cli-run.test.ts:393` (claim: exits 2 for a missing path) as claim rows at those lines; the `cli-format.test.ts:36-49` rows `the template path alone`, `--seed`, `a negative --seed`, `--budget at the lower bound`, `--budget at the upper bound`, `--quiet`, `--save with no name at the end`, `--site`; the `cli-format.test.ts:53-68` rows `no positional`, `only flags`, `--seed followed by a flag`, `a fractional --seed`, `a --seed with trailing letters` (rejected alternative: the refine as `Number.isSafeInteger(Number.parseInt(text, 10))`); the `cli-run.test.ts:135-146` rows `no positional`, `--seed with no value`, `a non-integer --seed`, `--budget with no value`, `a non-integer --budget`.

## Verdict

verdict: REQUEST_CHANGES
tip: 59894c8def05f3b3a584f7b39ec0ea14ef87f89a
text-only: no
