# SGS-249 review 6

- Branch `sgs-249-build-search-cli`, tip `981f5e86b46e586d1bf90192fabe688404821915`, base `origin/main` (holds SGS-246 to SGS-248). Full review (first review of this ticket).
- Scratch: `worktrees/review-sgs-249-build-search-cli`. Ran there: `npx tsc --noEmit` (clean), `npm run lint:dup` (0 clones), `npx vitest run lib/aoe4-build-order/search/` (6 files, 326 tests pass), `npx next build` (succeeds).
- `mutation-items.sh` over `origin/main..HEAD`: `at 981f5e86b46e586d1bf90192fabe688404821915 e384347432821af7`. That equals the final hash in the implementer-5 report, so the rows were checked one by one. No acceptance-test report exists for this ticket.
- I confirmed the tsx deviation myself: `npx tsx scripts/build-search.ts /nonexistent` in the task checkout fails with `listen EPERM ... /tmp/claude-1000/tsx-1000/339.pipe` (exit 1).

## Blocking findings

1. `lib/aoe4-build-order/search/cli-format.ts:9` - checklist(AoE4 build order) - `BUDGET_RANGE = { min: 1, max: 20000 }` copies `LIMITS.budget` from `search/template.ts:71`. REPO.md's AoE4 checklist says a constant copied from another `lib/aoe4-build-order/` module is blocking. Why it matters: the CLI bound and the template's `#search budget` bound can drift apart. The implementer's out-of-scope note names the copy itself. Direction: export the budget bounds from `template.ts` (for example `export const SEARCH_BUDGET_RANGE = LIMITS.budget`, or move `budget` out of `LIMITS` into an exported constant) and import that in `cli-format.ts`.
2. `lib/aoe4-build-order/search/cli-format.ts:24-28` - checklist(AoE4 build order) - `parseInteger` copies `integer` from `search/template.ts:133-137`: the same `/^-?\d+$/` pattern (`INTEGER`, `template.ts:80`) and the same `Number.isSafeInteger` check, with the same message shape. Why it matters: it is a copied helper in the same directory, so the two integer rules can drift. Direction: export `INTEGER` (or an integer-parse helper) from `template.ts` and use it in `cli-format.ts`. This can merge with finding 3.
3. `lib/aoe4-build-order/search/cli-format.ts:38-76` - convention (input validation) - the CLI arguments cross a trust boundary, and their structure has 6 fields: the template path, `--seed`, `--budget`, `--save [name]`, `--site` and `--quiet`. That is over the common.md threshold of 5, and `REPO.md` `schemaLibrary` is `zod`. Every value is still checked by hand: the integer pattern, the budget range, the blank or over-100 save name. `CliOptions` (`:12-20`) is declared by hand, not inferred. Why it matters: common.md Input validation makes this always blocking. Direction: keep the token loop, since zod does not tokenize argv, but have it collect raw strings only. Validate the collected record with a zod schema in `cli-format.ts`: `seed` an integer string by the shared `INTEGER` pattern; `budget` an integer within the shared budget bounds; `save.name` trimmed, non-blank and at most `SAVED_NAME_MAX_CHARS`; `site` with trailing slashes dropped by a transform. Infer `CliOptions` with `z.infer`, and map the first zod issue to the existing `{ ok: false, message }` shape so the current messages and exit 2 stay. Zod is browser-safe, so the module keeps its browser-safe rule.
4. `lib/aoe4-build-order/search/cli-run.test.ts:374-376` - lifecycle / convention - the entry-point `describe` calls `mkdtempSync` and `writeFileSync` while vitest collects the tests, and nothing removes the directory. Every `npm test` run leaves a `build-search-*` directory in the OS temp dir, even when the tests are filtered out. The sibling tests create and remove theirs: `lib/aoe4-build-order/build-store.test.ts:24-31` (`mkdtempSync` in `beforeEach`, `rmSync(dir, { recursive: true, force: true })` in `afterEach`) and `refresh-snapshot.test.ts:77-83`. Direction: create the directory and file in `beforeAll` and remove them in `afterAll` with `rmSync(directory, { recursive: true, force: true })`.
5. `lib/aoe4-build-order/search/cli-run.test.ts:163, :183, :201` - test - the implementer's Mutation checks have no claim row for three claims these test names make:
   - `:163` claims "accepts --site without --save"; its assertion is `:165`.
   - `:183` claims "exits 1"; its assertion is `:187`.
   - `:201` claims "which the unmodified data cannot parse"; its assertions are `:204` and `:205`.

   Assertion-item rows exist for `:165`, `:187` and `:204`, but the record must hold one claim row per name claim. Why it matters: a name claim without a claim row is a blocking `test` finding (review Contract). Direction: in the next implementer report's Mutation checks, add one claim row for each, giving the item `file:line`, the claim's words, a break and its failing assertion. Possible breaks: `:163` is broken by `parseCliArguments` rejecting `--site` when `save` is null (fails `:165`); `:183` by `cli-run.ts` returning `EXIT.usage` for template issues (fails `:187`); `:201` by `parseSearchTemplate` ignoring unknown buildings, a working alternative (fails `:204`).
6. `lib/aoe4-build-order/search/cli-run.test.ts:377-378` - contract - acceptance criterion 11 says the entry-point test starts the script "through the installed `tsx` binary", but the test spawns `node --import tsx scripts/build-search.ts`. I confirmed that the binary cannot start in the factory sandbox: its CLI opens a unix socket and the sandbox refuses `listen` with `EPERM`. A test that runs the binary would fail every factory `npm test` (`commands.unit`), so the code cannot meet the criterion as written. `node --import tsx` loads the same `tsx` package's loader, so it still proves what the criterion's parenthetical asks: the script returns the run function's exit code, and the loader handles the `lib/` and game data JSON imports. Only the `package.json` script string and the tsx CLI wrapper go unexercised. Direction: keep the spawn. The criterion is restated (below) so the binary run becomes the owner's check, and the manager should add the tsx socket limit to REPO.md `## Tooling gaps`.

## Acceptance criteria

1. Arguments - pass. `cli-format.test.ts:35-71` covers valid input, with `--save` absent, bare, named, followed by a flag, and followed by a plain token. `cli-run.test.ts:135-161` makes each usage error its own row and checks exit 2; it also covers `--budget` 0 and 20001 rejected and 1 and 20000 accepted. The "always consumes" alternative is recorded as failing `cli-run.test.ts:343`; "never consumes" fails `cli-format.test.ts:50` (row `--save followed by a plain token`) and `cli-run.test.ts:336`.
2. Template file - pass. `cli-run.test.ts:171-181` covers a missing path, a directory and an unreadable file through the injected reader: exit 2, the path in the message, no search and no fetch.
3. Template issues - pass. `cli-run.test.ts:183-190` gives two issues on lines 2 and 4, exit 1 and no search.
4. (respec 1) Game data - pass. `cli-run.test.ts:193-211` uses a building that exists only in the injected data: the unmodified data exits 1, and the injected data searches, prints the build and saves `zzhut` steps. The record shows breaks to `loadGameData('english')` in the parse, the search and the catalog each fail `:206`.
5. (respec 1) Output - pass. The per-candidate lines are in order with index, phase, holes and rejection kind (`:214-226`). They are written before the search returns, checked by the `searchBuilds` spy (`:228-233`). `--quiet` drops them and keeps the summary (`:251-259`), and the summary terms are checked (`:235-249`). `cli-format.test.ts:111-126` covers each age, including not reached.
6. Determinism - pass. `cli-run.test.ts:266-286`: the same seed and budget give the same text, a different seed changes it (restarts asserted first), and the flags beat the template's values.
7. No best - pass. `cli-run.test.ts:289-302`: exit 3, the tally `stall: 3` then `invalid: 1`, no best text, and no fetch with `--save`.
8. `--save` request - pass. `cli-run.test.ts:304-338`: one POST, the default site, the trailing-slash rows, JSON content type, the body equal to `textToBuildOrder(bestText)` plus the name, `durationSeconds` 180, and the name rows, including the explicit name winning over a template name and the 100-character cuts.
9. `--save` reply - pass. `cli-run.test.ts:340-363` covers 201 success, and exit 4 after the summary for 200, 400, 413, 429 with `Retry-After`, 503, a 201 without `editSecret`, and a rejected fetch.
10. Exit 0 requires a best and a successful save - pass (`cli-run.test.ts:355-369`).
11. Entry point - fail as written (finding 6). The spawn uses `node --import tsx`, not the installed binary. The two tests otherwise do what the criterion asks: exit 0 with the best text on stdout, exit 2 for a missing path, and their own 60 s timeouts.
12. tsc, lint:dup, tables, existing tests unchanged - pass. I ran tsc and lint:dup clean; tsc includes `scripts/build-search.ts`. The cases are `it.each` tables, and no pre-existing test was edited.
13. Docs - pass. `docs/aoe4-build-order-search.md` states the directives with their defaults (checked against `template.ts:71-73` and the defaults at `:475`), the issue codes (`template.ts:21`), the score, constraint and optimizer rules (checked against `optimize.ts` and `score.ts`), and the flags, exit codes and save target (checked against `cli-format.ts` and `cli-run.ts`). It gives no measured timing or count. In `ARCHITECTURE.md`, no row keeps the old `.mjs`-only or "own ticket" text. `lib/aoe4-build-order/README.md` names each `search/*` module and links the doc, and `README.md` lists the command.
14. No INVARIANTS.md regressions - pass (below).

## Invariants

- A1 holds. The runner has no game numbers, and the save name cap is the imported `SAVED_NAME_MAX_CHARS`. The budget bound is a copy (finding 1), but it is not a game number.
- A2 is not touched.
- A3 holds. `cli-run.ts` and `cli-format.ts` have no clock and no randomness, and the seed goes through `SearchOptions.seed`.
- S3 holds. `--budget` is checked against 1..20000 in `parseCliArguments` before `searchBuilds` runs (`cli-run.ts:222-227`).

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md, so there are no bot findings.

## UI inspection

Not run: the diff changes no UI that renders in a browser.

## Non-blocking notes

- `scripts/build-search.ts:13`: `loadGameData('english')` is evaluated before `runBuildSearch` and outside the `.then` rejection handler. A data-load throw would be an uncaught error and exit 1, which the doc assigns to template issues, not 70 as `docs/aoe4-build-order-search.md:165` describes for unexpected errors. Only corrupted shipped data can trigger it. Consider `Promise.resolve().then(() => runBuildSearch(..., loadGameData('english')))`.
- `scripts/build-search.ts:16`: `process.exit(code)` right after `process.stdout.write`. That is safe on Linux, where pipes and TTYs are written synchronously, but on macOS piped stdout is asynchronous and output could be cut short. `process.exitCode = code` avoids this.
- `cli-format.ts:157-167`: `isCreatedBody` re-implements `isCreateResponse` from `components/apps/aoe4-build-order/named-build-client.ts:28-30`. The CLI accepts any numeric `revision`, while the page requires `revision === 1`. `lib/` cannot import from `components/`, so moving `isCreateResponse` into `lib/aoe4-build-order/named-builds.ts` would let both share it (backlog candidate).
- `cli-format.ts:43`: a single-dash token such as `-q` counts as a positional, so the message is "expected one template file, got 2" rather than "unknown flag". The exit code is still 2.
- `cli-run.test.ts:279-286`: the `--seed` override check depends on seeds 1 and 2 giving different text for `withSeedAndBudget`. That condition is asserted only for the plain `grid` text in the previous test. The record shows `seed: undefined` failing `:285`, so it holds today.
- `--site` is not checked as a URL. A bad value surfaces as a fetch error and exit 4, which the ticket allows.

## Coverage

- Files reviewed: every file in the diff (`ARCHITECTURE.md`, `README.md`, `docs/aoe4-build-order-search.md`, `lib/aoe4-build-order/README.md`, `search/cli-format.ts`, `search/cli-run.ts`, both test files, `scripts/build-search.ts`, `package.json`, and `package-lock.json` (only tsx, esbuild and its platform packages added, plus one `peer` flag npm regenerated)).
- Read for context: `search/template.ts`, `search/optimize.ts`, `search/score.ts`, `saved-builds.ts`, `pages/api/aoe4-build-order/named-builds/index.ts` and `named-build-client.ts`, the sibling tests `build-store.test.ts`, `refresh-snapshot.test.ts` and `refresh-snapshot-cli.test.ts`, and the CLI section of design/M16.md.
- Mutation record: every item the script prints has a row, and each failing line is the item's own. Missing claim rows are finding 5.
- REPO.md review checklist: I did "Every diff" (build run; no page touched, so no page was loaded) and "AoE4 build order" (findings 1 and 2; no engine rule or UI change). The other sections do not apply.
- Not reviewable here: `npm run build-search` through the tsx binary (sandbox `listen EPERM`) and the live-site POST, which is the ticket's listed owner check.

## Required fixes

- [ ] lib/aoe4-build-order/search/cli-format.ts:9 - remove `BUDGET_RANGE`; export the budget bounds from `search/template.ts` (from `LIMITS.budget`) and import them in `cli-format.ts`; keep the message `--budget must be 1..20000, got N`.
- [ ] lib/aoe4-build-order/search/cli-format.ts:24 - remove the copied `parseInteger` pattern; export `INTEGER` (or an integer helper) from `search/template.ts` and use it.
- [ ] lib/aoe4-build-order/search/cli-format.ts:38 - validate the collected argument record with a zod schema: `seed` integer, `budget` integer in the shared bounds, `save.name` trimmed, non-blank and at most `SAVED_NAME_MAX_CHARS`, `site` trailing slashes dropped. Infer `CliOptions` with `z.infer`, and map the first issue to `{ ok: false, message }` so the existing messages and exit 2 stay. The token loop only tokenizes.
- [ ] lib/aoe4-build-order/search/cli-run.test.ts:374 - create the temp directory and template file in `beforeAll` and remove them in `afterAll` with `rmSync(directory, { recursive: true, force: true })`, as `build-store.test.ts:24-31` does.
- [ ] lib/aoe4-build-order/search/cli-run.test.ts:163 - add claim rows to the Mutation checks: `:163` "accepts --site without --save" (assertion `:165`), `:183` "exits 1" (assertion `:187`), `:201` "which the unmodified data cannot parse" (assertion `:204`), each with a break that fails that assertion.
- [ ] lib/aoe4-build-order/search/cli-run.test.ts:378 - no code change: keep the `node --import tsx` spawn; the criterion is restated to match.
  criterion: 11: The entry point: one test starts `scripts/build-search.ts` as a child process with `node --import tsx` (the loader the `tsx` binary starts; the binary itself cannot start in the factory sandbox, which refuses its unix socket) on a small template file it writes, and sees exit 0 and the best text on stdout; a second run on a missing path sees exit 2 (a test fails if the script is not wired to the run function's exit code or `tsx` cannot load `lib/` imports and the game data JSON). The test sets its own timeout. Running `npm run build-search -- <template file>` through the installed binary is the owner's check.

## Verdict

verdict: REQUEST_CHANGES
tip: 981f5e86b46e586d1bf90192fabe688404821915
text-only: no
