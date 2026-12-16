# SGS-249 review 10

- Branch `sgs-249-build-search-cli`, tip `59894c8def05f3b3a584f7b39ec0ea14ef87f89a`, base `origin/main`. Rework 2 changed only the record: the tip is the one I bounced in review 8, and no commit was made (the scratch's `HEAD` and the branch ref are both `59894c8`). Following the rule for a bounced tip, I checked only that review 8's Required fix landed and that nothing else changed.
- Scratch: `worktrees/review-sgs-249-build-search-cli`. I ran `mutation-items.sh` over `origin/main..HEAD`. It printed `at 59894c8def05f3b3a584f7b39ec0ea14ef87f89a ff783280f593a525`, which equals the hash quoted in implementer-9's Mutation checks. No acceptance-test report exists for this ticket, so I checked the new rows one by one against the items the script prints and against the code at the tip (`cli-format.ts:13-77`, `cli-run.ts:64`, `scripts/build-search.ts`).
- I ran no tests and no mutations. The code is byte-identical to the code review 8 reviewed (tsc, lint:dup, vitest and next build were clean there).

## Rework 2 Required fix

The fix asked for one row per listed item, each a break against the current zod parser that fails the item's own assertion. It landed. Every item now has a row, and I traced each break against the code to confirm it fails the assertion that row names:

- `cli-run.test.ts:160`: `--budget 20000` with `.max(BUDGET_LIMITS.max - 1` exits 2, and `--budget 1` with `.min(BUDGET_LIMITS.min + 1` exits 2. Both fail `:160`.
- `cli-run.test.ts:343` and the `:341` claim "exits 0": changing `cli-run.ts:64` to `return EXIT.saveFailed` makes the 201 path exit 4, which fails `:343`. The `:358` rows expect 4, and `:365` returns at `:57`, so no other test masks it. This is a different break from the parser break I suggested, but it is a working break that fails the item's own assertion.
- `cli-run.test.ts:387`, three claim rows:
  - "exits 0": `process.exit(code === 0 ? 1 : code)` fails `:389`.
  - "best build on stdout": writing to stderr fails `:390`.
  - "through the script": `argv.slice(3)` drops the file, so the run exits 2 and fails `:389`.
- `cli-run.test.ts:393`, claim row "exits 2 for a missing path": `code === 2 ? 1 : code` fails `:396`.
- Each `cli-format.test.ts:36-49` row named in the fix fails `:50` for that row alone:
  - `the template path alone`: an early return when there is a single non-flag token.
  - `--seed` (`n + 1` when the seed is positive) and `a negative --seed` (`Math.abs`): each moves only its own sign.
  - The budget bounds: `min + 1` and `max - 1`.
  - `--quiet`: `index !== 1` is false only for `['t.txt', '--quiet']`. `:43` keeps `--quiet` at index 2.
  - `--save with no name at the end`: the `next !== undefined` guard.
  - `--site`: the `endsWith('/')` fallback. `:48` still passes.
- Each `cli-format.test.ts:53-68` row named in the fix fails `:70`:
  - `no positional` and `only flags`: an injected positional.
  - `--seed followed by a flag`: `hasValue` is forced true for `--seed`, so the error becomes "must be an integer", not "needs a value".
  - `a fractional --seed` and `a --seed with trailing letters`: widened regexes give `ok: true` with 1.5 or NaN.
  - The rejected alternative the fix named, the refine written as `Number.isSafeInteger(Number.parseInt(text, 10))`, is recorded as a working implementation. It accepts `1.5`, `12abc` and `1e3`, so it fails `:70` on those three rows and `cli-run.test.ts:149` on `a non-integer --seed`.
- Each `cli-run.test.ts:135-146` row named in the fix fails its own test's assertions:
  - `no positional`: the injected positional reads file `x` and still exits 2, so `:149` passes. The row fails `:150` instead (the last line is the read error, not `USAGE`), and the record names `:150`.
  - `--seed with no value`, `a non-integer --seed`, `--budget with no value` and `a non-integer --budget` (falling back to 1): each runs to exit 0 and fails `:149`.
- Mutation hygiene: the breaks ran in a `mutate-sgs-249` scratch provisioned through `link-node-modules.sh`, the lockfile-keyed install REPO.md `commands.build` uses. `git diff --exit-code` was clean after each break, and the task checkout's `tree-record.sh` hash `6d9b3f28...` was the same before and after.

Nothing besides the report changed: no file was touched and the tip did not move.

## Blocking findings

None.

## Acceptance criteria

The code is unchanged since review 8, so I carry its verdicts forward. Criteria 1 and 11 were open there only because of record gaps, and this rework closes them.

1. Arguments - pass (record gap closed).
2. Template file - pass.
3. Template issues - pass.
4. (respec 1) Game data - pass.
5. (respec 1) Output - pass.
6. Determinism - pass.
7. No best - pass.
8. `--save` request - pass.
9. `--save` reply - pass.
10. Exit 0 requires a best and a successful save - pass.
11. (rework 1) Entry point - pass (claim rows for `:387` and `:393` are now recorded).
12. tsc, lint:dup, tables, existing tests - pass (review 8, same tip).
13. Docs - pass.
14. No INVARIANTS.md regressions - pass.

## Invariants

No code changed. As in review 8: A1, A3 and S3 hold. A2, S1 and S2 are not touched.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`, so there are no bot findings.

## UI inspection

Not run: the diff changes no UI that renders in a browser.

## Non-blocking notes

- Implementer-9's item lines for some table rows point at the wrong line. `FT:45 row --site` is the `--site` row at `cli-format.test.ts:47`. The cli-run rows are listed at `R:135/137/139/140/141`, but they sit at `cli-run.test.ts:136` (`no positional`), `:139` (`--seed with no value`), `:140` (`a non-integer --seed`), `:141` (`--budget with no value`) and `:142` (`a non-integer --budget`). Each row is still identified by its exact `it.each` label, and its failing `file:line` is correct, so the record is unambiguous. This is not blocking.
- Review 8's non-blocking notes still stand, since the code did not change: the duplicated safe-integer half of the integer rule, the hand-declared `collected` type, the `loadGameData` call outside the rejection handler, and `process.exit` right after `stdout.write`.

## Coverage

- Reviewed: implementer-9's Mutation checks against review 8's Required fixes. I traced each break against `cli-format.ts`, `cli-run.ts:57,64`, `scripts/build-search.ts`, `cli-format.test.ts:34-72` and `cli-run.test.ts:134-168, 340-399`, and confirmed that the tip and the branch ref are unchanged.
- No new code to review. Lint and the REPO.md review checklist were last run in review 8 at this same tip.

## Verdict

verdict: APPROVE
tip: 59894c8def05f3b3a584f7b39ec0ea14ef87f89a
