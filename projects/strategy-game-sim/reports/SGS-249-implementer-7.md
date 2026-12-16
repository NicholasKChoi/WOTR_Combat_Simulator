# SGS-249 implementer report (pass 7, Rework 1)

- Ticket: SGS-249; branch `sgs-249-build-search-cli`; tip `59894c8def05f3b3a584f7b39ec0ea14ef87f89a` (one new commit on `981f5e86`, no merge needed).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-249-build-search-cli`
- Own-commit check: skipped (the checkout has no `origin/sgs-249-build-search-cli` ref); `checkout.sh task` reused it at the same tip.

## Required fixes (all done)

- [x] `cli-format.ts:9` `BUDGET_RANGE` removed; `template.ts` exports `BUDGET_LIMITS = LIMITS.budget`, imported by `cli-format.ts`. Message stays `--budget must be 1..20000, got N`.
- [x] `cli-format.ts:24` `parseInteger` removed; `template.ts` exports `INTEGER`, used in the schema.
- [x] `cli-format.ts:38` the token loop only tokenizes (positionals, raw `--seed`/`--budget`/`--site` text, `--save`, `--quiet`; keeps `unknown flag` and `needs a value`). A zod `optionsSchema` validates: seed integer, budget integer in `BUDGET_LIMITS`, `save.name` trimmed, non-blank, at most `SAVED_NAME_MAX_CHARS`, `site` trailing slashes dropped, exactly one positional. `CliOptions = z.infer<typeof optionsSchema>`; the first issue maps to `{ ok: false, message }`; messages and exit 2 unchanged.
- [x] `cli-run.test.ts` entry point: temp dir and file made in `beforeAll`, removed in `afterAll` with `rmSync(directory, { recursive: true, force: true })`.
- [x] Claim rows for `:163`, `:183`, `:201` added below.
- [x] `node --import tsx` spawn kept; no change.

## Files touched

- `lib/aoe4-build-order/search/template.ts`: `export` on `INTEGER`, new `export const BUDGET_LIMITS`.
- `lib/aoe4-build-order/search/cli-format.ts`: parser rewritten as tokenizer plus zod schema.
- `lib/aoe4-build-order/search/cli-run.test.ts`: entry-point setup and teardown moved into hooks.

## Tests

- `cli-format.test.ts` + `cli-run.test.ts`: 103 passed. `npm test`: 121 files passed, 1 skipped; 4009 tests passed, 2 skipped (pre-existing live blob tests). No pre-existing test edited beyond the setup move above (no assertion changed).
- Codegen: not set. Lint: `npx tsc --noEmit` clean, `npm run lint:dup` 0 clones. Build: unchanged from pass 5 (no route or page change; not re-run).
- No acceptance spec added or edited.

## Doc claims

No doc text changed. The search doc's runner section (flags, defaults, exit codes, 100-character name cap, usage error for blank or long explicit names) still matches `parseCliArguments`; the messages are unchanged. Comments: the `parseCliArguments` doc and the `save` field doc (`Present when --save was given; name is null when it had no name`) now sit in `cli-format.ts` on the function and on the schema field; both are true of the code.

## Mutation checks

Quoted line of the table-building run and the final run (same): `at 59894c8def05f3b3a584f7b39ec0ea14ef87f89a ff783280f593a525`. The item list is the whole branch against `origin/main`; the pass-5 table in `SGS-249-implementer-5.md` still holds for every item whose production line did not change. This pass re-ran the breaks for what the rework touched: all parser rows (the parser was rewritten) and the entry-point items (lines moved), plus the three requested claim rows.

Ran in the `mutate-249` scratch (`checkout.sh scratch ... mutate-249 sgs-249-build-search-cli sgs-249-build-search-cli`), provisioned with `link-node-modules.sh .`. `tree-record.sh` of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both (clean tree, work committed). Each break restored the file; scratch `git status` clean; scratch removed.

| item | break | failing line |
|---|---|---|
| cli-format.test.ts:50 row `--save followed by a flag` (rejected alternative: `--save` always consumes) | cli-format.ts `name: hasValue ? next : null` -> `next ?? null` | cli-format.test.ts:50 |
| cli-format.test.ts:50 rows `--save followed by a plain token`, `name with surrounding spaces`, `100 characters` (alternative: `--save` never consumes) | same -> `name: null` | cli-format.test.ts:50 |
| cli-format.test.ts:70 / cli-run.test.ts:149 row `--budget 20001` | schema `.max(BUDGET_LIMITS.max` -> `+ 1` | cli-format.test.ts:70, cli-run.test.ts:149 |
| cli-format.test.ts:70 / cli-run.test.ts:149 row `--budget 0` | `.min(BUDGET_LIMITS.min` -> `.min(0` | cli-format.test.ts:70, cli-run.test.ts:149 |
| cli-format.test.ts:70 row `a non-numeric --budget` (`1e3`; alternative: plain `Number` check) | drop `INTEGER.test(text) &&` | cli-format.test.ts:70 |
| cli-format.test.ts:70 / cli-run.test.ts:149 row `a blank --save name` | `.min(1,` -> `.min(0,` | cli-format.test.ts:70, cli-run.test.ts:149 |
| same rows `101 characters` | `.max(SAVED_NAME_MAX_CHARS` -> `+ 1` | cli-format.test.ts:70, cli-run.test.ts:149 |
| cli-format.test.ts:50 row `surrounding spaces` | drop `.trim()` | cli-format.test.ts:50 |
| cli-format.test.ts:50 row `--site with a trailing slash`; cli-run.test.ts:323 | `site` transform returns it unchanged | cli-format.test.ts:50, cli-run.test.ts:323 |
| cli-format.test.ts:70 / cli-run.test.ts:149 row `two positionals` | `.length(1` -> `.min(1` | cli-format.test.ts:70, cli-run.test.ts:149 |
| cli-format.test.ts:70 row `an unknown flag` | unknown flag no longer returns | cli-format.test.ts:70, cli-run.test.ts:149 |
| cli-format.test.ts:70 rows `--seed/--budget/--site with no value` | drop the `needs a value` return | cli-format.test.ts:70 |
| cli-run.test.ts:165 claim row (:163 "accepts --site without --save") | cli-run.ts `if (options.save === null) return EXIT.ok;` -> usage exit when `--site` is `http://elsewhere` | cli-run.test.ts:165 |
| cli-run.test.ts:187 claim row (:183 "exits 1") | cli-run.ts template-issues return `EXIT.usage` | cli-run.test.ts:187 |
| cli-run.test.ts:204 claim row (:201 "which the unmodified data cannot parse") | cli-run.ts `parseSearchTemplate(file.text.replace(/zzhut/g, 'house'), data)` | cli-run.test.ts:204 |
| cli-run.test.ts:389 (entry point exit 0 through the script) | build-search.ts `loadGameData('english')` -> `undefined as never` | cli-run.test.ts:389 |
| cli-run.test.ts:390 (best text on stdout) | `process.stderr.write` | cli-run.test.ts:390 |
| cli-run.test.ts:396 (entry point exit 2) | `process.exit(code === 2 ? 0 : code)` | cli-run.test.ts:396 |
| cli-run.test.ts:397 (path in the output) | cli-run.ts message `cannot read file: ` (and stdout to stderr) | cli-run.test.ts:397 (also :178 for the unit rows) |

## Invariant check

A3 (no clock or randomness in the runner) and A1 (the name cap is `SAVED_NAME_MAX_CHARS`; the budget bounds are now the template's `LIMITS.budget`, one source) upheld; S3 (budget capped 1..20000 before the search) upheld, rows `--budget 0`, `20001`, `1`, `20000`. A2 not touched.

## Unverified assumptions added

None.

## Out-of-scope findings

- `/tmp/claude-1000` holds about 549 leftover `build-search-*` temp dirs from earlier runs of the old entry-point test (it created the dir at collection time and never removed it). The test now cleans up after itself; the old dirs are in the sandbox temp area, not the repo.
- `tsx` binary still cannot start in the factory sandbox (unix socket refused); `npm run build-search -- <template>` remains the owner's check, as the criterion states.

## Verdict

verdict: needs_review
tip: 59894c8def05f3b3a584f7b39ec0ea14ef87f89a
