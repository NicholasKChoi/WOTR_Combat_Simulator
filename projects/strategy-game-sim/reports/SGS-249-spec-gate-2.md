# SGS-249 spec gate (report 2)

Read at `origin/main`. SGS-246, SGS-248 and SGS-247 are not integrated, so I read their tickets and design/M16.md for the contracts. No scratch checkout was made.

Lint: `ticket-lint.py` gave no errors and 4 warnings.
- `sibling-overlap` with SGS-250 on `data/aoe4-build-order/README.md`: the file is only named under this ticket's Out of scope. SGS-250 says it runs in parallel with this ticket, and the doc and scripts rule belong here. Fine as written.
- 3 `code-search` warnings on criteria at lines 69, 75 and 76. Each criterion is proven by a test or `tsc` (the log-line order test, the child-process test, the type-check), not by a search, so they are false positives.

## Checks that passed

- Grounded scope: `SAVED_NAME_MAX_CHARS` (100, `saved-builds.ts`), `CreateNamedBuildResponse` (`id`, `path`, `editSecret`, `revision`, `updatedAt`), `namedBuildPath` (`?n=<id>`), `textToBuildOrder`, `buildOrderCatalog` and `loadGameData` all exist and match what the ticket quotes. The `ARCHITECTURE.md` line 43 quote matches. `saved-builds.ts` imports only zod and local modules, so `cli-format.ts` can stay browser-safe.
- The POST route has no origin check. It needs `buildOrder` and `durationSeconds`, caps the name at 100 characters, and rate-limits per client. This agrees with the ticket's Unverified assumptions.
- Names match SGS-247 and SGS-248 and design/M16.md: `parseSearchTemplate(text, data)`, `SearchTemplate.name` empty when absent, `SearchOptions.onCandidate`, `SearchOutcome`, `stoppedBy`.
- Docs search: the only stale statement is the `scripts/` row of `ARCHITECTURE.md` (line 43). The data README's `.mjs` mentions are file descriptions and stay true. `README.md` and `lib/aoe4-build-order/README.md` are covered in Scope.
- Tests and config: no existing test or config pins `package.json` scripts or the `scripts/` contents. `.jscpd.json` covers `lib/aoe4-build-order`, so the new `search/` code is under the duplication check, and the criterion already requires `lint:dup`.
- No `Depends on` problem, no rule exception, and Risk `standard` is consistent (no `criticalPaths` symbol is touched). The 200 LOC estimate is under the size cap, the diagram is present, and `On merge: none` is correct.

## Notes

- `--save <path>` with the path first means the path is taken as the save name and the positional is missing. That is a usage error by the rules as written. The doc should show the template path before `--save`.
- An unparseable `--site` makes `fetch` reject, which exits 4 under the existing rule. State this in one line, or let the usage error cover it. It is edge behavior only.
- `--seed` has no stated range beyond "integer". A negative or very large seed goes to `SearchOptions` as given. This is fine if SGS-247 and SGS-248 accept any integer, so confirm that when implementing.

## Spec gaps

- Scope, run function - the ticket never says where the run function gets `GameData`. `parseSearchTemplate(text, data)` and `searchBuilds(template, data, options)` both need it, and the save step names `loadGameData('english')` only for the catalog. Criterion 4 parses templates "with the same test game data the neighbouring search tests use", which means the data is injected, but the Scope never says so. An implementer could call `loadGameData` inside the run function, and the output tests would then run on the full English data. Proposed fix: state that the run function takes `GameData` as an injected input, that `scripts/build-search.ts` supplies `loadGameData('english')`, and that the parse, the search and the save catalog (`buildOrderCatalog(data)`) all use that one value.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
