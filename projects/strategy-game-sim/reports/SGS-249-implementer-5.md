# SGS-249 implementer report (pass 5)

- Ticket: SGS-249, Add the `npm run build-search` runner with `--save`
- Branch: `sgs-249-build-search-cli` (base `origin/main`, which already holds SGS-246 to SGS-248)
- Tip SHA: `981f5e86b46e586d1bf90192fabe688404821915` (one commit on top of `origin/main`)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-249-build-search-cli`
- Checkout was created by this run (no pre-call record or own-commit check applies).

## Prominent deviation (reviewer decision)

The ticket's entry-point criterion says the test starts `scripts/build-search.ts` "through the installed `tsx` binary". In this sandbox that cannot run: `tsx`'s CLI opens a unix socket (`<tmpdir>/tsx-<uid>/<pid>.pipe`) and the sandbox refuses `listen` (`Error: listen EPERM: operation not permitted /tmp/claude-1000/tsx-1000/336.pipe`; with a short dir under `/tmp/claude` it is still `EPERM`). `npm run build-search` therefore fails here for the same reason, whatever the script does.

What I did instead: the entry-point tests spawn `node --import tsx scripts/build-search.ts <file>`, which is the loader the `tsx` binary starts for the script (same TypeScript transform, same `lib/` and JSON imports). They pass here. They do not exercise the `tsx` CLI wrapper itself, and the `package.json` script string `tsx scripts/build-search.ts` is the one thing nothing here ran. A one-line check outside the sandbox: `npm run build-search -- <template file>`. If the reviewer wants the binary in the test, change the spawn to `node_modules/.bin/tsx scripts/build-search.ts`; it will fail inside this sandbox only.

## Files touched

- `package.json`: script `"build-search": "tsx scripts/build-search.ts"`; devDependency `tsx` `^4.23.16`.
- `package-lock.json`: lock entries for `tsx`, `esbuild` and the `@esbuild/*` platform packages (generated with `npm install --save-dev tsx --package-lock-only`; only dependency entries changed).
- `lib/aoe4-build-order/search/cli-format.ts` (new): `parseCliArguments`, `candidateLine`, `rejectionTally`, `summaryLines`, `noBestLines`, `saveName`, `saveNamedBuild`, `FetchLike`, `USAGE`, `DEFAULT_SITE`, `BUDGET_RANGE`. Browser-safe (imports `format-time`, `saved-builds`, types).
- `lib/aoe4-build-order/search/cli-run.ts` (new): `runBuildSearch(argv, io, data)` with injected `readFile`, `write`, `fetch` and `GameData`; returns the exit code.
- `scripts/build-search.ts` (new): the only file with `process.argv`, `node:fs`, global `fetch`, stdout and `process.exit`; the only caller of `loadGameData('english')`.
- `lib/aoe4-build-order/search/cli-format.test.ts`, `cli-run.test.ts` (new): unit tests.
- `docs/aoe4-build-order-search.md` (new): templates, scoring, optimizer, runner.
- `ARCHITECTURE.md`: `scripts/` row rewritten (`.mjs` run with Node, not type-checked, imports nothing from `lib/`; `.ts` runs with `tsx`, is type-checked by `tsc`, may import from `lib/`, example `scripts/build-search.ts`); new `AoE4 build search` row.
- `lib/aoe4-build-order/README.md`: one sentence naming `scripts/build-search.ts` as the one command-line entry point; new `### Build search` subsection (each `search/*` module, link to the search doc).
- `README.md`: commands table row for `npm run build-search -- <template>`.

## Tests run

- New unit tests: `cli-format.test.ts` 56 tests, `cli-run.test.ts` 47 tests, all pass.
- `npm test` (full suite): 121 files passed, 1 skipped; 4009 tests passed, 2 skipped (the two `blob-build-store.live.test.ts` tests, a known pre-existing skip in REPO.md Tooling gaps).
- Invariants encoded: A3 (same template, seed and budget write the same text; different `--seed` changes it where restarts run; `--seed` and `--budget` override the template), A1 (the save name cap is `SAVED_NAME_MAX_CHARS`, imported; the runner holds no game numbers), S3 (`--budget` 0 and 20001 exit 2, 1 and 20000 accepted), injected game data (a building that exists only in the injected data parses, searches and saves; the unmodified data exits 1), log lines written while the search runs (a spy on `searchBuilds` records whether it had returned at each write), exit 0 needs a best and a successful save, exit 4 after the summary for 200, 400, 413, 429 with `Retry-After`, 503, a 201 without `editSecret`, and a rejected `fetch`.
- No acceptance spec file was added or edited (no criterion names one).

## Pre-existing tests edited

None.

## Doc claims

Each sentence is checked against the code that makes it true.

- `ARCHITECTURE.md` Scripts row: "A `.ts` script runs with `tsx`, is type-checked by `tsc`, and may import from `lib/`, as `scripts/build-search.ts` does." Made true by `package.json` `scripts."build-search"`, `tsconfig.json` `include` `**/*.ts`, and `scripts/build-search.ts` importing `../lib/aoe4-build-order/...` (`npx tsc --noEmit` passes with it).
- `ARCHITECTURE.md` build search row: "None imports `node:*`, `fs`, `process` or React" for `template.ts score.ts optimize.ts random.ts cli-format.ts cli-run.ts`; made true by their import lists (`grep -n -E "node:|from 'fs'|process|react"` over the six files matches only an unrelated local named `node` in `template.ts:387`). "`scripts/build-search.ts` is the only file that reads files, the network and `process.argv`" is true of `scripts/build-search.ts` (`readFileSync`, `fetch`, `process.argv`).
- `docs/aoe4-build-order-search.md` runner section: flags, defaults and exit codes are `parseCliArguments` (`cli-format.ts`), `DEFAULT_SITE`, `BUDGET_RANGE`, and `EXIT` in `cli-run.ts` (`ok 0, templateIssues 1, usage 2, noBest 3, saveFailed 4`). "exits 70" for an unexpected error is `scripts/build-search.ts` `process.exit(70)`. The save body, name rule and 100-character cut are `cli-run.ts` and `saveName` in `cli-format.ts`; "a name from the template or file is cut" and "an explicit name over 100 characters is a usage error" are `saveName` and `parseSaveName`. The link line is `saved: <site><path>` (`saveNamedBuild`).
- `docs/aoe4-build-order-search.md` templates, scoring and optimizer sections restate the SGS-247 and SGS-248 behavior from `search/template.ts`, `score.ts`, `optimize.ts` (defaults `20:00`, `military at 15:00 20:00`, `weight 4 from 8:00 to 16:00`, `stall 120s`, `budget 1500`, `seed 1` are `DEFAULT_DURATION`, `DEFAULT_SCORE`, the `parseSearchTemplate` initial object). "`stopped`: the caller's `shouldStop` returned true (the command never sets it)": `cli-run.ts` passes no `shouldStop`. The doc gives no timing or evaluation count as a measured result.
- `lib/aoe4-build-order/README.md`: module descriptions name the exported functions that exist (`parseSearchTemplate`, `expandSearchTemplate`, `scoreSearchResult`, `searchBuilds`, `seededRandom`, `runBuildSearch`).
- `README.md` row: "Network access only for `--save`": only `saveNamedBuild` calls `fetch`, reached only when `options.save` is set.
- Comments added: `cli-format.ts` header and the `parseCliArguments` doc ("`--save` takes the next token as its name unless that starts with `--`": `hasValue`), `cli-run.ts` header and `runBuildSearch` doc (the exit codes: `EXIT`), `scripts/build-search.ts` header. Test-file comments: the `SMALL`, `GRID`, `NO_BEST` fixture comments and the entry-point comment (tsx binary opens a socket), each true of the fixture or the sandbox error quoted above.

## Pinned outputs

None. The tests compare against the engine's outcome computed in the test (`searchBuilds` on the same template and data) or against fixed fixture values built in the test.

## Mutation checks

Quoted `mutation-items.sh` line of the run the table below was built from: `at 4ed48162ac33641e4e5bea355b031470c103b34c 80cf6982adb34e80`. Final line at the handoff tip: `at 981f5e86b46e586d1bf90192fabe688404821915 e384347432821af7`. The hash differs because one table row changed after the main run: `cli-format.test.ts` row `a non-numeric --seed` became `a --seed with trailing letters` (`12abc`), same line, and I added four breaks for rows the main run left without a failing break (below); the `mutation-items.sh` item list (file:line and kind per line) is identical between the two runs, so no other item's line or text changed.

Ran in the `mutate-249` scratch (`checkout.sh scratch ... mutate-249 sgs-249-build-search-cli sgs-249-build-search-cli`), provisioned with `link-node-modules.sh .` (the repo lockfile install); no codegen is set. Each break was applied by a script that replaces one text in the scratch, runs `npx vitest run lib/aoe4-build-order/search/cli-format.test.ts lib/aoe4-build-order/search/cli-run.test.ts` through `run.sh`, and restores the file text; `git status` of the scratch was clean after each pass. 143 breaks in total, each failed at least one test. `tree-record.sh` of the task checkout before (clean at the first commit) and after the scratch work: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the task checkout was untouched (the tree is clean in both records, since every edit was committed).

### Assertion items (one row each; the break is `file:line` of the production line, the change, and the failing line is the item's own assertion)

| item | break | failing line |
|---|---|---|
| cli-format.test.ts:50 | cli-format.ts:26 `/^-?\d+$/` -> `/^\d+$/` (negative seed row) | cli-format.test.ts:50 |
| cli-format.test.ts:70 | cli-format.ts:60 unknown-flag check -> `if (false) return` (row `rejects an unknown flag`) | cli-format.test.ts:70 |
| cli-format.test.ts:80 | cli-format.ts:104 `${template.score.category}` -> `spend` | cli-format.test.ts:80 |
| cli-format.test.ts:90 | cli-format.ts:89 `reachedAt === null` -> `=== undefined` (row `age never reached`) | cli-format.test.ts:90 |
| cli-format.test.ts:99 | cli-format.ts:113 count accepted candidates under `accepted` | cli-format.test.ts:99 |
| cli-format.test.ts:113 | cli-format.ts:131 `'not reached'` -> `'never'` | cli-format.test.ts:113 |
| cli-format.test.ts:129 | cli-format.ts:126 always write `template: ` line | cli-format.test.ts:129 |
| cli-format.test.ts:134 | cli-format.ts:140 `${kind}: ${count}` -> `${kind} ${count}` | cli-format.test.ts:134 |
| cli-format.test.ts:154 | cli-format.ts:145 file name `''` when the path has no `/` (row `whole path with no directory`) | cli-format.test.ts:154 |
| cli-format.test.ts:166 | cli-format.ts:182 `headers: {...}` -> `headers: {}` | cli-format.test.ts:166 |
| cli-format.test.ts:167 | cli-format.ts:187 `saved: ${site}${created.path}` -> `saved: ${created.path}` | cli-format.test.ts:167 |
| cli-format.test.ts:185 | cli-format.ts:161 drop the `id` check (row `201 without id`) | cli-format.test.ts:185 |
| cli-format.test.ts:186 | cli-format.ts:191 `error instanceof Error ? error.message : String(error)` -> `(error as Error).message` (row `rejection that is not an Error`) | cli-format.test.ts:186 |
| cli-run.test.ts:149 | cli-format.ts:70 `> BUDGET_RANGE.max` -> `> BUDGET_RANGE.max + 1` (row `--budget 20001`) | cli-run.test.ts:149 |
| cli-run.test.ts:150 | cli-run.ts:32 drop `io.write(USAGE)` | cli-run.test.ts:150 |
| cli-run.test.ts:151 | cli-run.ts:31 drop `io.write(args.message)` | cli-run.test.ts:151 |
| cli-run.test.ts:152 | cli-run.ts:32 read a file (try/catch around `io.readFile('x')`) before returning usage | cli-run.test.ts:152 |
| cli-run.test.ts:153 | cli-run.ts:32 run `searchBuilds` before returning usage | cli-run.test.ts:153 |
| cli-run.test.ts:160 | cli-format.ts:70 `> max` -> `>= max` (row `--budget 20000`; also `<=` min for row `--budget 1`) | cli-run.test.ts:160 |
| cli-run.test.ts:165 | cli-run.ts:57 no-save path returns `EXIT.noBest` | cli-run.test.ts:165 |
| cli-run.test.ts:166 | cli-run.ts:57 no-save path also calls `saveNamedBuild` | cli-run.test.ts:166 |
| cli-run.test.ts:177 | cli-run.ts:38 read failure returns `EXIT.templateIssues` | cli-run.test.ts:177 |
| cli-run.test.ts:178 | cli-run.ts:23 message without the path (`cannot read file:`) | cli-run.test.ts:178 |
| cli-run.test.ts:179 | cli-run.ts:38 run `searchBuilds` after a read failure | cli-run.test.ts:179 |
| cli-run.test.ts:180 | cli-run.ts:38 call `saveNamedBuild` after a read failure | cli-run.test.ts:180 |
| cli-run.test.ts:187 | cli-run.ts:44 template issues return `EXIT.usage` | cli-run.test.ts:187 |
| cli-run.test.ts:188 | cli-run.ts:44 extra output line `searching anyway` after the issues (also: print only the first issue; `issue.line + 1`) | cli-run.test.ts:188 |
| cli-run.test.ts:189 | cli-run.ts:44 run `searchBuilds` after template issues | cli-run.test.ts:189 |
| cli-run.test.ts:204 | cli-run.ts:44 template issues return `EXIT.usage` (unmodified data row of the injected-data test) | cli-run.test.ts:204 |
| cli-run.test.ts:205 | cli-run.ts:43 `line N: invalid` instead of the issue message | cli-run.test.ts:205 |
| cli-run.test.ts:206 | cli-run.ts:59 `buildOrderCatalog(data)` -> `buildOrderCatalog(loadGameData('english'))` (with `if (!converted.ok) return EXIT.saveFailed`; the same test also fails for `parseSearchTemplate(file.text, loadGameData('english'))` and `searchBuilds(template, loadGameData('english'), ...)`) | cli-run.test.ts:206 |
| cli-run.test.ts:207 | cli-format.ts:133 drop `outcome.bestText` from the summary | cli-run.test.ts:207 |
| cli-run.test.ts:209 | cli-run.ts:62 post a second time | cli-run.test.ts:209 |
| cli-run.test.ts:218 | optimize.ts:133 `restart()` throws `exhausted` at once | cli-run.test.ts:218 |
| cli-run.test.ts:219 | score.ts:43 stall rule never rejects | cli-run.test.ts:219 |
| cli-run.test.ts:222 | cli-run.ts:50 write each candidate line twice | cli-run.test.ts:222 |
| cli-run.test.ts:223 | cli-format.ts:88 `kind === 'age'` -> `!== 'age'` (wrong rejection text) | cli-run.test.ts:223 |
| cli-run.test.ts:225 | cli-format.ts:133 summary line `#best build:` starts with `#` | cli-run.test.ts:225 |
| cli-run.test.ts:231 | cli-run.ts:50 `options.quiet ? undefined : ...` -> `true ? undefined : ...` (no log line ever) | cli-run.test.ts:231 |
| cli-run.test.ts:232 | cli-run.ts:47 collect candidates in `onCandidate`, write them after `searchBuilds` returns | cli-run.test.ts:232 |
| cli-run.test.ts:240 | cli-run.ts:57 no-save path returns `EXIT.noBest` | cli-run.test.ts:240 |
| cli-run.test.ts:241 | cli-format.ts:127 `best point (#0)` | cli-run.test.ts:241 |
| cli-run.test.ts:242 | cli-format.ts:128 `score:` prints the first spend term | cli-run.test.ts:242 |
| cli-run.test.ts:243 | cli-format.ts:129 spend term line without the category | cli-run.test.ts:243 |
| cli-run.test.ts:244 | cli-format.ts:130 float penalty times 2 | cli-run.test.ts:244 |
| cli-run.test.ts:245 | cli-format.ts:119 `evaluated:` prints `candidates.length + 1` | cli-run.test.ts:245 |
| cli-run.test.ts:246 | cli-format.ts:119 `stopped by: budget` | cli-run.test.ts:246 |
| cli-run.test.ts:247 | cli-format.ts:133 drop `outcome.bestText` | cli-run.test.ts:247 |
| cli-run.test.ts:248 | cli-format.ts:126 never write the `template:` line | cli-run.test.ts:248 |
| cli-run.test.ts:254 | cli-run.ts:50 no log line ever (`true ? undefined`) | cli-run.test.ts:254 |
| cli-run.test.ts:255 | cli-run.ts:50 `--quiet` ignored | cli-run.test.ts:255 |
| cli-run.test.ts:256 | cli-run.ts:56 `--quiet` prints no summary | cli-run.test.ts:256 |
| cli-run.test.ts:257 | cli-run.ts:56 drop the summary loop | cli-run.test.ts:257 |
| cli-run.test.ts:258 | cli-run.ts:57 no-save path returns `EXIT.noBest` | cli-run.test.ts:258 |
| cli-run.test.ts:269 | optimize.ts:168 budget fixed at 3 candidates | cli-run.test.ts:269 |
| cli-run.test.ts:270 | cli-format.ts:106 random leading space in the log line (clock/randomness in the runner) | cli-run.test.ts:270 |
| cli-run.test.ts:275 | optimize.ts:133 no restarts | cli-run.test.ts:275 |
| cli-run.test.ts:276 | cli-run.ts:48 `seed: options.seed` -> `seed: undefined` | cli-run.test.ts:276 |
| cli-run.test.ts:283 | cli-run.ts:49 the template wins as a working alternative: `budget: options.budget ?? 1500` (flag ignored when absent and template budget ignored) | cli-run.test.ts:283 |
| cli-run.test.ts:284 | cli-run.ts:49 `budget: options.budget` -> `undefined` (the template's budget wins over `--budget`) | cli-run.test.ts:284 |
| cli-run.test.ts:285 | cli-run.ts:48 `seed: undefined` (template seed wins over `--seed`) | cli-run.test.ts:285 |
| cli-run.test.ts:295 | cli-run.ts:54 no best returns `EXIT.usage` | cli-run.test.ts:295 |
| cli-run.test.ts:296 | cli-run.ts:53 print only the title, no tally | cli-run.test.ts:296 |
| cli-run.test.ts:300 | cli-run.ts:53 also call `saveNamedBuild` when there is no best | cli-run.test.ts:300 |
| cli-run.test.ts:310 | cli-run.ts:62 post twice | cli-run.test.ts:310 |
| cli-run.test.ts:312 | cli-format.ts:180 URL `/api/aoe4-build-order/builds` | cli-run.test.ts:312 |
| cli-run.test.ts:313 | cli-format.ts:181 `method: 'PUT'` | cli-run.test.ts:313 |
| cli-run.test.ts:314 | cli-format.ts:182 no JSON content type | cli-run.test.ts:314 |
| cli-run.test.ts:315 | cli-run.ts:62 `durationSeconds: 1200` | cli-run.test.ts:315 |
| cli-run.test.ts:323 | cli-format.ts:64 keep the trailing slash of `--site` (double slash) | cli-run.test.ts:323 |
| cli-run.test.ts:336 | cli-run.ts:61 ignore the explicit name (`saveName(null, ...)`): row `--save name over the template name` | cli-run.test.ts:336 |
| cli-run.test.ts:343 | cli-format.ts:54 `--save` always consumes the next token (the rejected alternative; "never consumes" is `const named = null`, fails the plain-token rows in cli-format.test.ts:50 and cli-run.test.ts:336) | cli-run.test.ts:343 |
| cli-run.test.ts:344 | cli-format.ts:187 link without the site | cli-run.test.ts:344 |
| cli-run.test.ts:358 | cli-format.ts:163 drop the `editSecret` check (row `201 without editSecret`; status `>= 200 && < 300` fails row `200`) | cli-run.test.ts:358 |
| cli-run.test.ts:359 | cli-run.ts:56 no summary when `--save` is given | cli-run.test.ts:359 |
| cli-run.test.ts:361 | cli-format.ts:189 failure lines start with `saved: nothing` | cli-run.test.ts:361 |
| cli-run.test.ts:362 | cli-run.ts:62 post twice | cli-run.test.ts:362 |
| cli-run.test.ts:367 | cli-run.ts:57 no-save path returns `EXIT.noBest` | cli-run.test.ts:367 |
| cli-run.test.ts:368 | cli-run.ts:57 no-save path also posts | cli-run.test.ts:368 |
| cli-run.test.ts:382 | build-search.ts:13 `loadGameData('english')` -> `undefined as never` | cli-run.test.ts:382 |
| cli-run.test.ts:383 | build-search.ts:10 `process.stderr.write` | cli-run.test.ts:383 |
| cli-run.test.ts:389 | build-search.ts:15 `process.exit(0)` | cli-run.test.ts:389 |
| cli-run.test.ts:390 | build-search.ts:7 `process.argv.slice(3)` | cli-run.test.ts:390 |

### Test items (one claim row per claim the name makes; `file:line` of the claim's assertion)

| item | claim | break | assertion |
|---|---|---|---|
| cli-format.test.ts:77 | the index | cli-format.ts:106 drop `candidate.index` from the line | cli-format.test.ts:80 |
| cli-format.test.ts:77 | the phase | cli-format.ts:106 drop `candidate.phase` | cli-format.test.ts:80 |
| cli-format.test.ts:77 | every hole | cli-format.ts:83 `holes.slice(0, 1)` | cli-format.test.ts:80 |
| cli-format.test.ts:77 | declaration order | cli-format.ts:83 `holes` reversed | cli-format.test.ts:80 |
| cli-format.test.ts:77 | the score terms | cli-format.ts:104 `.join('+')` -> `.join(' ')`; `float` sign dropped; rounding to integer | cli-format.test.ts:80 |
| cli-format.test.ts:95 | counts each kind | cli-format.ts:113 `+ 1` -> `+ 2` | cli-format.test.ts:99 |
| cli-format.test.ts:95 | most common first | cli-format.ts:115 no `.sort`; ascending sort | cli-format.test.ts:99 |
| cli-format.test.ts:111 | best point | cli-format.ts:127 `#0` | cli-format.test.ts:113 |
| cli-format.test.ts:111 | spend terms | cli-format.ts:129 category dropped; time as raw seconds | cli-format.test.ts:113 |
| cli-format.test.ts:111 | float penalty | cli-format.ts:130 penalty times 2 | cli-format.test.ts:113 |
| cli-format.test.ts:111 | each age (reached and not reached) | cli-format.ts:131 raw seconds; `'never'` | cli-format.test.ts:113 |
| cli-format.test.ts:111 | evaluated count | cli-format.ts:119 `candidates.length + 1` | cli-format.test.ts:113 |
| cli-format.test.ts:111 | stop reason | cli-format.ts:119 `stopped by: budget` | cli-format.test.ts:113 |
| cli-format.test.ts:111 | best text | cli-format.ts:133 drop `outcome.bestText` | cli-format.test.ts:113 |
| cli-format.test.ts:128 | leaves out the template line with no name | cli-format.ts:126 always write it | cli-format.test.ts:129 |
| cli-format.test.ts:132 | lists the rejection kinds (title, counts, format) | cli-format.ts:140 format `${kind} ${count}`; tally `+ 2` | cli-format.test.ts:134 |
| cli-format.test.ts:163 | JSON body | cli-format.ts:183 `String(body)` | cli-format.test.ts:166 |
| cli-format.test.ts:163 | once, to the named-builds route | cli-format.ts:180 `/builds`; method `PUT` | cli-format.test.ts:166 |
| cli-format.test.ts:163 | the link and the edit secret | cli-format.ts:187 link without site; secret prints `id` | cli-format.test.ts:167 |
| cli-run.test.ts:163 | uses it for nothing | cli-run.ts:57 no-save path posts | cli-run.test.ts:166 |
| cli-run.test.ts:183 | one `line N: message` per issue; runs no search | cli-run.ts:43 first issue only; search after issues | cli-run.test.ts:188, 189 |
| cli-run.test.ts:201 | parse uses the injected data | cli-run.ts:41 `parseSearchTemplate(file.text, loadGameData('english'))` | cli-run.test.ts:206 |
| cli-run.test.ts:201 | search uses the injected data | cli-run.ts:47 `searchBuilds(template, loadGameData('english'), ...)` | cli-run.test.ts:206 |
| cli-run.test.ts:201 | the save catalog uses the injected data | cli-run.ts:59 `buildOrderCatalog(loadGameData('english'))` | cli-run.test.ts:206 |
| cli-run.test.ts:214 | one line per candidate, in order | cli-run.ts:50 each line twice; lines reversed | cli-run.test.ts:222 |
| cli-run.test.ts:214 | index, phase, holes | cli-format.ts:106 / :83 | cli-run.test.ts:222 |
| cli-run.test.ts:214 | rejection kind | cli-format.ts:88 dispatch inverted | cli-run.test.ts:223 |
| cli-run.test.ts:228 | written while the search runs | cli-run.ts:47 write after `searchBuilds` returns | cli-run.test.ts:232 |
| cli-run.test.ts:235 | best point, spend terms, float penalty, evaluated count, stop reason, best text | see rows cli-run.test.ts:241 to 247 above | cli-run.test.ts:241 to 247 |
| cli-run.test.ts:251 | no log line | cli-run.ts:50 `--quiet` ignored | cli-run.test.ts:255 |
| cli-run.test.ts:251 | still the summary | cli-run.ts:56 `--quiet` prints no summary | cli-run.test.ts:256 |
| cli-run.test.ts:266 | same text for the same template, seed and budget | cli-format.ts:106 random leading space | cli-run.test.ts:270 |
| cli-run.test.ts:273 | a different seed changes the text | cli-run.ts:48 `seed: undefined` | cli-run.test.ts:276 |
| cli-run.test.ts:273 | where random choices run | optimize.ts:133 no restarts | cli-run.test.ts:275 |
| cli-run.test.ts:279 | `--seed` overrides the template | cli-run.ts:48 `seed: undefined` | cli-run.test.ts:285 |
| cli-run.test.ts:279 | `--budget` overrides the template | cli-run.ts:49 `budget: undefined` | cli-run.test.ts:284 |
| cli-run.test.ts:279 | not the other way round (template values win: working alternative) | cli-run.ts:49 `budget: options.budget ?? 1500` | cli-run.test.ts:283 |
| cli-run.test.ts:292 | exits 3 | cli-run.ts:54 `EXIT.usage` | cli-run.test.ts:295 |
| cli-run.test.ts:292 | rejection kinds with counts, most common first | cli-format.ts:115 ascending sort; no sort | cli-run.test.ts:296 |
| cli-run.test.ts:292 | no best text | cli-run.ts:53 also writes `best build: none` | cli-run.test.ts:296 |
| cli-run.test.ts:299 | no fetch call with `--save` | cli-run.ts:53 posts when there is no best | cli-run.test.ts:300 |
| cli-run.test.ts:305 | once | cli-run.ts:62 posts twice | cli-run.test.ts:310 |
| cli-run.test.ts:305 | the default site | cli-run.ts:62 `options.site` (always the flag) vs `DEFAULT_SITE` constant: `site: 'http://x'` default | cli-run.test.ts:312 |
| cli-run.test.ts:305 | JSON body of the best build | cli-format.ts:183 `String(body)` | cli-run.test.ts:315 |
| cli-run.test.ts:305 | the template duration | cli-run.ts:62 `durationSeconds: 1200` | cli-run.test.ts:315 |
| cli-run.test.ts:341 | the link and the edit secret | cli-format.ts:187 | cli-run.test.ts:344 |
| cli-run.test.ts:341 | exits 0 | cli-format.ts:54 (the `--save` always-consumes break leaves no name and a `--save` of a non-name) | cli-run.test.ts:343 |
| cli-run.test.ts:365 | exits 0 without `--save` | cli-run.ts:57 `EXIT.noBest` | cli-run.test.ts:367 |
| cli-run.test.ts:365 | whether or not a site is reachable (no fetch) | cli-run.ts:57 posts | cli-run.test.ts:368 |
| cli-run.test.ts:380 | exit 0 and the best build on stdout through the script | build-search.ts:10 stderr; `argv.slice(3)`; data `undefined` | cli-run.test.ts:382, 383 |
| cli-run.test.ts:386 | exit 2 for a missing path | build-search.ts:15 `process.exit(0)` | cli-run.test.ts:389 |

### Table rows

Every `it.each` row of the two files (rows in `parseCliArguments` 13 valid and 15 error, `candidateLine` 5, `saveName` 5, `saveNamedBuild` 12, usage errors 11, accepted budgets 2, template file 3, `--site` 2, name rows 5, reply rows 7) was checked: each of the 103 test titles fails under at least one break (a `grep` of the failing titles over all 143 break outputs against the verbose test list). The four rows the main run left unbroken got their own break afterwards, each failing the row's own title: `reads the template path alone` (cli-format.ts:74 `positionals[0].toUpperCase()`, and `site: 'http://x'` default), `reads --save with no name at the end` (cli-format.ts:56 `name` becomes `''` when `--save` is the last token), `rejects a --seed with trailing letters` (cli-format.ts:26 the `parseInt` alternative: `Number.isNaN(Number.parseInt(text, 10))`, which accepts `12abc`), `fails on a rejected fetch` (cli-format.ts:191 `String(error)`).

Rejected alternatives written as working implementations: `--save` always consumes the next token (cli-format.ts:54) and never consumes it (same lines); the template's `--seed` and `--budget` winning over the flags (cli-run.ts:48 and :49); integer parsing by `parseInt` (cli-format.ts:26); a status `200..299` counting as saved (cli-format.ts:187); the explicit `--save` name ignored when the template has a name (cli-format.ts:146 and cli-run.ts:61).

## Codegen, build, lint

- Codegen: not set in REPO.md.
- Build: `npx next build` (after `link-node-modules.sh .`) succeeded; the page and API routes list as before. No new route.
- Lint: `npx tsc --noEmit` clean (it includes `scripts/build-search.ts` and both test files), `npm run lint:dup` found 0 clones in both configs.
- Could not reproduce: `npm run build-search` itself (the `tsx` CLI socket, see the deviation above).

## Invariant check

- A3: the runner has no clock or randomness; the seed goes through `SearchOptions.seed`; a break that adds a random character to the log line fails `cli-run.test.ts:270` ("same text").
- A1: the runner holds no game numbers; the name cap is `SAVED_NAME_MAX_CHARS` from `saved-builds.ts`; the budget range `1..20000` is a CLI bound, not a game number (it repeats the template's budget bound; see the open finding below).
- S3: `--budget` is validated 1..20000 before the search runs (rows `--budget 0`, `20001`, `1`, `20000`).
- A2 not touched.
- INVARIANTS.md regressions: none found.

## Unverified assumptions added

None added to the ticket. The one the ticket already lists (live site accepts an unauthenticated JSON POST) is faked by the injected `fetch` in `cli-run.test.ts` (`reply`). Related and covered by the same fake: `Response.headers.get('Retry-After')` returns the header value or `null`.

## Defects fixed in code this ticket adds or changes

None found beyond what the tests drove: the first run of the tests exposed that `float -0` printed for a zero penalty; `candidateLine` now prints `number(-penalty)`, which shows `0`.

## Out-of-scope findings

- The `1..20000` budget range exists in two places: `LIMITS.budget` in `search/template.ts` (not exported) and `BUDGET_RANGE` in `search/cli-format.ts`. The ticket asks for the cap in the runner and the template parser's constant is private, so I did not touch `template.ts`; exporting it and importing it in `cli-format.ts` would remove the copy. Evidence: `template.ts` `const LIMITS = {..., budget: { min: 1, max: 20000 } }`.
- `tsx`'s CLI cannot start in the factory sandbox (unix socket `listen` is refused), so any future test or check that runs the `tsx` binary will fail there.

## Verdict

verdict: needs_review
tip: 981f5e86b46e586d1bf90192fabe688404821915
