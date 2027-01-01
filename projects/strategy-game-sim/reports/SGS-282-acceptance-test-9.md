# SGS-282 acceptance-test report

- Branch `sgs-282-abbasid-guides`, tip `a93f50c809f1239c868a9093c37f55b6d52d3296` (unchanged by this gate). First, full run.
- Base: the task checkout's `origin/main` and merge base, `8c3cc32a71c8d9ee6629655abb4a70041f559ef4`. The main checkout's `origin/main` has since moved to `6a4c47eb3b814f26a6bf9073255fa4ab675e32cf` (see "Current main").
- Result: no failure traced to this branch. No acceptance test added. 10 existing page tests failed on the branch. All 10 also fail at the merge base (9 every time, 1 intermittently).

## Tests written

None. Nothing was committed.

The diff is two guide JSON files, two list entries in `lib/aoe4-build-order/guides/guides.ts`, and unit tests. At the tip, no page, API route or CLI imports the guide modules or reads `data/aoe4-build-order/guides/` (a search of `pages/`, `components/`, `scripts/`, `utils/` and `acceptance/` finds nothing). The diff adds or edits no acceptance spec.

I considered posting each guide's build to the unchanged `/api/aoe4-build-order/simulate` route to show that its steps start. I did not write it. The criteria are stated on `listGuides()` and `compareGuide`, and `guides.test.ts` already covers them directly. Importing those functions into Playwright would only repeat the unit tests.

## Criteria not expressible in this harness

- 1 and 2 (`listGuides()` entries, fields and checkpoints): library values with no API, page or CLI boundary at the tip.
- 3 (`compareGuide` problems, checkpoints reached, every step started, Military Wing step): library behavior, no boundary at the tip. Current main adds the `guide-check` command, which is one; see "Current main".
- 4 (every guide line accounted for): a review check against the live page, not runtime behavior.
- 5 (no invariant regressions): no acceptance test of its own. The existing specs below are the regression check.

## Harness run

The harness ran on Chromium. Each command was one `run-command.py` call, `link-node-modules.sh . && npm run acceptance:setup && npx playwright test <filters>`, split by file name.

| Filters | Tests | Passed | Failed |
|---|---|---|---|
| `aoe4-simulate` | 526 | 526 | 0 |
| `aoe4-abbasid aoe4-build aoe4-named aoe4-request aoe4-record aoe4-repeat aoe4-save aoe4-data` | 443 | 441 | 2 |
| `aoe4-auto aoe4-chart aoe4-civ aoe4-compact aoe4-compare` | 152 | 148 | 4 |
| `aoe4-editor aoe4-gathered aoe4-help aoe4-key aoe4-legend aoe4-marker aoe4-min aoe4-my aoe4-opened` | 158 | 157 | 1 |
| `aoe4-page aoe4-population aoe4-rename aoe4-results aoe4-set aoe4-split aoe4-step aoe4-units` | 239 | 236 | 3 |
| Total | 1518 | 1508 | 10 |

- Skipped tests: none reported.
- Specs for the other apps were not run.
- `npx vitest run lib/aoe4-build-order/guides` on the branch: 130 passed. This is supporting evidence for criteria 1 to 3. I did not mutation-check those unit tests.

## Failures, all present at the merge base

I ran these 10 at `8c3cc32` in the `mutate-SGS-282` scratch with `--repeat-each=3`.

| Test | Observed on the branch | At the merge base |
|---|---|---|
| `acceptance/aoe4-build-order-step-band.spec.ts:140` start row clears a band | expected 0 bands and 0 active, got 5 and 1 | 3 of 3 failed |
| `acceptance/aoe4-build-sets.spec.ts:329` member labels at 1200 px | `barShare` expected true, got false | 3 of 3 failed |
| `acceptance/aoe4-auto-run.spec.ts:141` Enter and build select skip the pause | 60 s timeout waiting for the simulate response | 3 of 3 failed |
| `acceptance/aoe4-chart-views.spec.ts:280` tick labels, 1200 px | `chart-units-produced` "0:00" overlaps "0" | 3 of 3 failed |
| `acceptance/aoe4-chart-views.spec.ts:280` tick labels, 1800 px | same overlap | 3 of 3 failed |
| `acceptance/aoe4-civ.spec.ts:138` civ select label | `getByLabel('Civ')` matches `civ-select` and `set-browser-civ` | 3 of 3 failed |
| `acceptance/aoe4-marker-labels.spec.ts:77` hover labels every chart | expected false, got true | 3 of 3 failed |
| `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:460` two tier texts | the two texts overlap | 3 of 3 failed |
| `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:737` ring and dot texts | the two texts overlap | 3 of 3 failed |
| `acceptance/aoe4-set-browser.spec.ts:124` Open selects the set | selected set is not the searched one; also failed 1 of 3 when the spec was rerun alone | 0 of 3 failed in the line-filtered run; 4 of 8 failed with the whole spec at `--repeat-each=8` |

These are not classified as impl-defect or spec-gap against this ticket, since the branch changes nothing they exercise and they fail without it.

For `aoe4-set-browser.spec.ts:124`, the likely cause (read from the spec, not proven) is a race at lines 129-130: it fills the name and clicks the first row without waiting for the filtered results, so with other sets stored it can open another one. I did not diagnose the other nine.

## Current main

`origin/main` moved to `6a4c47e`, which adds the `guide-check` command, `acceptance/aoe4-guide-check-cli.spec.ts` and more guide tests. I put the branch's four files on top of it in the scratch (main does not change any of them):

- `acceptance/aoe4-guide-check-cli.spec.ts`: 17 passed.
- `npx vitest run lib/aoe4-build-order/guides`: 161 passed.
- `npm run guide-check` lists all three guides and exits 1, because some checkpoints are outside the default tolerance. The ticket allows that. No checkpoint is not-reached and no problem line is printed in the output shown. The outside ones are Eco Wing Feudal (-0:16) and second Town Center (+0:33), and 3-4 TC second Town Center completion (+0:33) and villagers at 8:40 (-4), 10:00 (-4) and 11:40 (-4).

These simulated values match the ones the review recorded at the older base.

## Mutation checks

None: this gate added no test, row, claimed case or assertion. The scratch was used only to run the merge base and current main, nothing was broken in it, and it is removed. It was provisioned with `link-node-modules.sh` and `npm run acceptance:setup`. `tree-record.py` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before and after; the two match.

## Lint and commit

No file written in the checkout, so there was nothing to lint or commit.

## Verdict
verdict: PASS
tip: a93f50c809f1239c868a9093c37f55b6d52d3296
