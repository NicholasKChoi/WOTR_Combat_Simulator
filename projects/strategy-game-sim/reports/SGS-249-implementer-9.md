# SGS-249 implementer report 9 (rework 2)

- Ticket: SGS-249. Branch: sgs-249-build-search-cli. Tip: 59894c8def05f3b3a584f7b39ec0ea14ef87f89a (unchanged; no commit made).
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-249-build-search-cli
- `checkout.sh task` reused the checkout; the branch has no `origin/` ref, so the own-commit check is skipped. Tip before and after is the same.

Rework 2 is a no-code-change fix: it asks for mutation rows in this report. No file was edited, and nothing was run beyond the breaks. The last code run of codegen, build and lint was at the same tip in the earlier pass. The code is byte-identical, so I did not rerun them.

## Files touched

None.

## Tests run

Unscratched baseline in the `mutate-sgs-249` scratch: `cli-run.test.ts` + `cli-format.test.ts`, 2 files, 103 tests passed. No acceptance spec file was added or edited.

## Doc claims

None added or changed.

## Mutation checks

`mutation-items.sh` line: `at 59894c8def05f3b3a584f7b39ec0ea14ef87f89a ff783280f593a525`. The final run at the tip prints the same hash, so no test file changed and the table stands.

The breaks ran in the `mutate-sgs-249` scratch (`checkout.sh scratch`, branch and base both the task branch). Provisioning: `link-node-modules.sh .` through `run.sh`. Each break was applied in the scratch, the named test files were run with `npx vitest run`, and the file was restored (`git diff --exit-code` clean after every break).

`tree-record.sh` on the task checkout, before the scratch and after removing it: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, with an empty status listing, both times. The two records match.

Paths: `F` = `lib/aoe4-build-order/search/cli-format.ts`, `R` = `lib/aoe4-build-order/search/cli-run.test.ts`, `FT` = `lib/aoe4-build-order/search/cli-format.test.ts`, `S` = `scripts/build-search.ts`.

| Item (file:line) | Break | Failing assertion |
|---|---|---|
| R:160 row `--budget 20000` | F budget schema: `.max(BUDGET_LIMITS.max, {` to `.max(BUDGET_LIMITS.max - 1, {` | R:160 (`accepts --budget 20000`, expected 2 to be 0) |
| R:160 row `--budget 1` | F: `.min(BUDGET_LIMITS.min, {` to `.min(BUDGET_LIMITS.min + 1, {` | R:160 (`accepts --budget 1`) |
| R:343 and claim "exits 0" of R:341 | F-run: `cli-run.ts` final `return saved.ok ? EXIT.ok : EXIT.saveFailed;` to `return EXIT.saveFailed;` | R:343 (`prints the link and the edit secret for a 201 and exits 0`, expected 4 to be 0) |
| R:387 claim "exits 0" (claim row) | S: `(code) => process.exit(code)` to `process.exit(code === 0 ? 1 : code)` | R:389 |
| R:387 claim "best build on stdout" (claim row) | S: `process.stdout.write` to `process.stderr.write` | R:390 (expected '' to contain the best text) |
| R:387 claim "through the script" (claim row) | S: `process.argv.slice(2)` to `process.argv.slice(3)` (the script no longer passes the file to the run function) | R:389 (expected 2 to be 0) |
| R:393 claim "exits 2 for a missing path" (claim row) | S: `process.exit(code === 2 ? 1 : code)` | R:396 (expected 1 to be 2) |
| FT:36 row `the template path alone` | F: before `safeParse`, `if (argv.length === 1 && !argv[0].startsWith('--')) return { ok: false, message: 'x' };` | FT:50, only this row |
| FT:37 row `--seed` | F: `seed: integerText('--seed').transform((n) => (n > 0 ? n + 1 : n)).optional()` | FT:50, only `reads --seed` |
| FT:38 row `a negative --seed` | F: `seed: integerText('--seed').transform((n) => Math.abs(n)).optional()` (the nonnegative alternative) | FT:50, only `reads a negative --seed` |
| FT:39 row `--budget at the lower bound` | F: `.min(BUDGET_LIMITS.min + 1, {` | FT:50, only that row |
| FT:40 row `--budget at the upper bound` | F: `.max(BUDGET_LIMITS.max - 1, {` | FT:50, only that row |
| FT:41 row `--quiet` | F: `collected.quiet = index !== 1;` | FT:50, only `reads --quiet` |
| FT:42 row `--save with no name at the end` | F: `if (next !== undefined) collected.save = { name: hasValue ? next : null };` (a trailing `--save` is ignored) | FT:50, only that row |
| FT:45 row `--site` | F: `else collected.site = next.endsWith('/') ? next : DEFAULT_SITE;` | FT:50, only `reads --site` |
| FT:54 row `no positional` | F: before `safeParse`, `if (argv.length === 0) collected.positionals.push('x');` | FT:70, only `rejects no positional` |
| FT:55 row `only flags` | F: before `safeParse`, `if (argv.length > 0 && collected.positionals.length === 0) collected.positionals.push('x');` | FT:70, only `rejects only flags` |
| FT:59 row `--seed followed by a flag` | F: `const hasValue = next !== undefined && (token === '--seed' \|\| !next.startsWith('--'));` | FT:70, only `rejects --seed followed by a flag` |
| FT:62 row `a fractional --seed` | F: refine to `/^-?\d+(\.\d+)?$/.test(text) && Number.isSafeInteger(Math.trunc(Number(text)))` | FT:70, only `rejects a fractional --seed` |
| FT:63 row `a --seed with trailing letters` | F: refine to `/^-?\d+[a-z]*$/.test(text) && Number.isSafeInteger(Number.parseInt(text, 10))` | FT:70, only `rejects a --seed with trailing letters` |
| FT:62-64 rejected alternative | F: refine as `Number.isSafeInteger(Number.parseInt(text, 10))` | FT:70 for `a fractional --seed`, `a --seed with trailing letters` and `a non-numeric --budget` (`1e3`); R:149 for `a non-integer --seed` |
| R:135 row `no positional` | the `no positional` break above | R:150 (`exits 2 with the usage for no positional`; it exits 2 naming an unreadable file, not the usage) |
| R:137 row `--seed with no value` | F: `if (!hasValue && token !== '--seed') return ...` | R:149 (expected 0 to be 2) |
| R:139 row `a non-integer --seed` | F: the fractional refine break above | R:149 |
| R:140 row `--budget with no value` | F: `if (!hasValue && token !== '--budget') return ...` | R:149 |
| R:141 row `a non-integer --budget` | F: `budget: z.string().transform((t) => (INTEGER.test(t) ? Number(t) : 1)).pipe(` (a non-integer budget falls back to 1) | R:149 (expected 0 to be 2) |

The row lines in the table are the entries of the `it.each` tables; the failing assertion lines are those the vitest output named. Some breaks fail a second row of the same table as a side effect (for example, the `--seed with no value` break also fails FT `rejects --seed followed by a flag`). The row listed is the one that fails on its own check, and no break leaves a row without a failing assertion.

## Codegen, build, lint

Not rerun; nothing changed since the previous pass at this tip.

## Invariant check

No code changed, so no invariant is touched.

## Unverified assumptions added

None.

## Defects fixed

None needed.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 59894c8def05f3b3a584f7b39ec0ea14ef87f89a
