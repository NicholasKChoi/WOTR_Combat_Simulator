# SGS-249 spec gate (report 4)

Read at `origin/main`. SGS-246, SGS-247 and SGS-248 are not integrated, so I read design/M16.md for their contracts. No scratch checkout was made.

Lint: `ticket-lint.py` gave no errors and 4 warnings.
- `sibling-overlap` with SGS-250 on `data/aoe4-build-order/README.md`: the file is named only under this ticket's Out of scope, so the two tickets can run in parallel.
- 3 `code-search` warnings on criteria at lines 70, 76 and 77. Each is proven by a test or `tsc` (the log-line order test, the child-process test, the type-check plus `lint:dup`), not by a search, so they are false positives.

## Checks

- Re-spec 1 closes the one gap from report 2. Scope makes `GameData` an injected input of the run function. It is used for the parse, the search and `buildOrderCatalog(data)`, and `scripts/build-search.ts` is the only caller of `loadGameData('english')`. A criterion proves the injection and the diagram edge names it.
- Grounded scope: `scripts/` holds only `smoke-preview.mjs`. `package.json` has no `build-search` script and no `tsx` today, as the ticket says it adds them. The `ARCHITECTURE.md` line 43 quote ("a plain `.mjs`", "gets its own ticket for how it runs") matches the base.
- Contracts: the CLI flags, output, exit codes 0 to 4, the default site, the `--budget` range and the save behavior match the design's "CLI (M16.5)" section and the Behavior rules rows. The design's criteria map puts the formatting in `search/cli-format.ts`, as the ticket does.
- Invariants: A3, A1 and S3 are named. No criterion contradicts them.
- Docs: the only untrue statement is the `scripts/` row of `ARCHITECTURE.md`, and it is in Scope. `README.md` and `lib/aoe4-build-order/README.md` are covered.
- Tests and config: no existing test pins the `package.json` scripts, `ARCHITECTURE.md` or the `scripts/` contents.
- Risk `standard` holds: no `criticalPaths` symbol changes. Size (200 LOC), diagram, Depends on, `On merge: none` and Unverified assumptions are in order. There is no rule exception.

## Notes

- `--save <path>` with the path first makes the path the save name and leaves the positional missing, which is a usage error by the rules as written. The doc should show the template path before `--save`.
- An unparseable `--site` makes `fetch` reject and exits 4 under the existing rule. It is edge behavior only.
- `--seed` has no stated range beyond "integer". Confirm that SGS-247 and SGS-248 accept any integer.

## Verdict
verdict: READY
