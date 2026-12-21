# SGS-260 acceptance-test 7

- Branch `sgs-260-civ-paste-line`, input tip `e6d28b7eadb195371149baed14f2266961518286`, base `origin/main`. First acceptance run.
- The diff adds no acceptance spec. The paste grammar, `textCiv`, formatter, `textToBuildOrder`, template check and `handleSearchStart` are already pinned by unit tests the review read. Playwright reaches only the `build-search` script through its public boundary, so the new spec covers that. No route or page takes the civ line (out of scope).

## Tests written

`acceptance/aoe4-build-search-civ.spec.ts`, each test running `scripts/build-search.ts` as a child process:

1. An Abbasid template (`civ: abbasid` first line) exits 0 and its best text starts with `civ: abbasid` then `start -> wood` (the runner loads Abbasid data; criterion 9).
2. A template with no civ line exits 0 and its best text starts with `start -> wood` (English data; no civ line).
3. `civ: french` exits 1 with `line 1: at start point: line 1: unknown civ "french"`.
4. A civ line in a block the start point skips exits 1 with the `paste` issue `at start point: civ: unknown civ "english"` (criterion 7, last sentence).
5. A civ line in a block the start point expands exits 0, logs the skipping grid point as `B=0 | rejected invalid: civ: unknown civ "english"`, and the best text starts with `civ: abbasid`.

## Results

- The new spec and the existing `aoe4-build-search-cli.spec.ts`, run through `run.sh` after `link-node-modules.sh` and `acceptance:setup`: 21 passed, 0 failed. The harness ran: Playwright started its `next dev` web server and Chromium.
- `npx tsc --noEmit && npm run lint:dup` passed (tsc exit 0, so the chain reached jscpd).
- Commit `338855d634794ccb87bc5b6240dea32e637cbc09` (test file only).

## Skipped tests

None.

## Mutation checks

All breaks ran in the `mutate-sgs-260` scratch, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`. After each break I ran `git checkout -- <file>` and `git diff --exit-code`, which reported clean (`RESET_OK`). Each run was the new spec file alone.

| Break | Fails | Failing check |
|---|---|---|
| `scripts/build-search.ts`: `() => loadGameData('english')` instead of `loadGameData` (the rejected "fixed english" choice) | 1, 4, 5 | test 1 `expect(status).toBe(0)`, got 1 with `template civ "abbasid" does not match the search data "english"` |
| `scripts/build-search.ts`: `() => loadGameData('abbasid')` | 2, 3 | test 2 status 0 vs 1 (mismatch naming `english`); test 3 expected the `unknown civ "french"` text |
| `parse-text.ts:305` message `unknown civ` changed to `bad civ` | 3 | test 3 `toContain('...unknown civ "french"')` |
| `search/cli-run.ts:43` civ taken as `english` whenever the text has an `#if` line, else `textCiv(text)` (a working alternative to `textCiv` of the raw text) | 4, 5 | test 4 `toContain('at start point: civ: unknown civ "english"')` got the mismatch issue; test 5 status 0 vs 1 |
| `schema.ts:546` catalog civ check always passes (`true ? undefined`) | 4, 5 | test 4 `toContain(...unknown civ "english")`; test 5 `toContain('B=0 | rejected invalid: ...')` |
| `search/cli-format.ts:134` summary drops lines starting with `civ:` | 1, 5 | test 1 `text.slice(0,2)` toEqual; test 5 `bestText[0]` is `start -> wood`, expected `civ: abbasid` |
| `search/cli-format.ts:134` summary prepends `civ: english` when the text has no civ line | 2 | test 2 `text[0]` is `civ: english`, expected `start -> wood` |

- Three breaks on `formatBuildOrderText` (`parse-text.ts:502`: never emit the civ line, always emit it, emit it twice) passed the spec. The script prints the expanded template text, not the formatted order, so these were not on the path. I did not keep them. I deleted two assertions that no break could fail independently: a `civ:` line count of 1 in test 1 and "no `civ:` line" in test 2. The `text[0]` and `slice(0,2)` checks stay. The formatter's behavior stays with the unit tests.
- I deleted two `not.toContain('best build:')` assertions (tests 3 and 4) for the same reason. The exit status 1 already fails first.
- Tree record of the task checkout before and after removing the scratch (taken after the final spec edit):
  - Status listing: `?? acceptance/aoe4-build-search-civ.spec.ts`, both times.
  - Hash: `5b23abcaa305dc2d8d160fb1dc80b51e78812554`, both times. The two records match.
  - An earlier record from before my last spec edits (hash `c23eda4cfe9c578c1b26fb4e0f577cf8c7385c85`) is superseded.
- The scratch was removed with `checkout.sh remove`.

## Criteria not expressed in this harness

- Criteria 1 to 6 and 8 (parse, `textCiv`, format, round trip, `textToBuildOrder` mapping, shipped templates) have no public boundary in Playwright: no route or page accepts the civ line, and both are out of scope. The unit tests cover them and review read them.
- Criterion 7's `parseSearchTemplate` mismatch issue cannot occur through the CLI, since data is picked by the template's civ. The unit tests cover it.
- Criterion 10 (docs) is review-checked.

## Verdict
verdict: PASS
tip: 338855d634794ccb87bc5b6240dea32e637cbc09
