# SGS-280 acceptance-test report

- Branch: `sgs-280-guide-format-and-comparison`, tip `f2cbd33debf72fdc26e5039840905e81ecdb942e` (unchanged by this gate)
- Base: `origin/main`, `2c2875758e1cd49bfd0298fe4646e22b06f116d4` (also the merge base)
- Result: no failure caused by this branch. No acceptance test added. 9 existing page tests fail, and all 9 also fail on the base.

## Tests written

None. Nothing was committed.

The ticket adds no public surface that Playwright can reach. The diff is a new library directory (`lib/aoe4-build-order/guides/`), one data file, unit tests and docs. No page, route or CLI imports the modules or reads `data/aoe4-build-order/guides/` (`git grep` for `guides/`, `compareGuide` and `listGuides` over `acceptance/`, `pages/` and `components/` finds nothing). The diff adds or edits no acceptance spec. A spec that imported `compareGuide` into Playwright would repeat the implementer's unit tests, which are out of this gate's scope. POSTing the guide's build to the unchanged simulate route would pin no acceptance criterion.

## Criteria not expressible in this harness

- Criteria 1 to 11 (schema, `listGuides`, the ENG 1TC guide, checkpoint values, tolerances, statuses, `problems`, circularity, `autoHouses` and run length): library behavior with no API, page or CLI boundary. The unit tests cover this layer; this gate did not rerun or mutation-check them.
- Criterion 12 (docs): not runtime behavior.
- Criterion 13 (no invariant regressions): no acceptance test of its own. The existing specs below are the regression check.

## Harness run

The harness ran on Chromium. Each command was one `run-command.py` call: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test <filters>`, split by file name to fit the 10 minute limit.

| Filters | Tests | Passed | Failed |
|---|---|---|---|
| `aoe4-simulate` | 526 | 526 | 0 |
| `aoe4-abbasid aoe4-build aoe4-named aoe4-request aoe4-record aoe4-repeat aoe4-save aoe4-data` | 443 | 441 | 2 |
| `aoe4-auto aoe4-chart aoe4-civ aoe4-compact aoe4-compare` | 152 | 148 | 4 |
| `aoe4-editor aoe4-gathered aoe4-help aoe4-key aoe4-legend aoe4-marker aoe4-min aoe4-my aoe4-opened` | 158 | 157 | 1 |
| `aoe4-page aoe4-population aoe4-rename aoe4-results aoe4-set aoe4-split aoe4-step aoe4-units` | 239 | 237 | 2 |
| Total | 1518 | 1509 | 9 |

- Skipped tests: none reported.
- Specs for the other apps were not run.
- One first attempt at the last three groups in a single command hit the 10 minute limit and left its `next dev` running on port 3233. I stopped that process group, which was from this checkout, and reran in smaller groups. The counts above come only from completed runs.
- `ffmpeg` downloads from `playwright.download.prss.microsoft.com` were refused by the network proxy during the first setup. The setup fetched it from `cdn.playwright.dev` instead.

## Failures, all present on the base

I ran these in a scratch checkout of the base commit (`mutate-SGS-280`, since removed) with `--repeat-each=3`. The run had 27 executions (9 tests, 3 each) and every one failed or timed out.

| Test | Observed on the branch |
|---|---|
| `acceptance/aoe4-build-order-step-band.spec.ts:140` start row clears a band | expected 0 bands and 0 active, got 5 and 1 |
| `acceptance/aoe4-build-sets.spec.ts:329` member labels at 1200 px | `barShare` expected true, got false |
| `acceptance/aoe4-auto-run.spec.ts:141` Enter and build select skip the pause | 60 s timeout waiting for the simulate response |
| `acceptance/aoe4-chart-views.spec.ts:280` tick labels, 1200 px | `chart-units-produced` "0:00" overlaps "0" |
| `acceptance/aoe4-chart-views.spec.ts:280` tick labels, 1800 px | same overlap |
| `acceptance/aoe4-civ.spec.ts:138` civ select label | `getByLabel('Civ')` matches both `civ-select` and `set-browser-civ` |
| `acceptance/aoe4-marker-labels.spec.ts:77` hover labels every chart | expected false, got true |
| `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:460` two tier texts | the two texts overlap |
| `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:737` ring and dot texts | the two texts overlap |

The base run also included the 1280 px case of `aoe4-chart-views.spec.ts:280` (the line filter selects all three widths). It passed on the branch and failed on the base, so it is likely intermittent or dependent on load. It is not one of the 9.

These are not classified as impl-defect or spec-gap against this ticket, since the branch changes nothing they exercise and they fail without it. I did not find their cause. The civ one looks like a stale locator, because the page has two controls labelled "Civ". The layout ones may depend on this machine's browser or fonts, which I did not check.

## Mutation checks

None: this gate added no test, row or assertion. The scratch checkout was used only to run the base, and nothing was broken in it. The task checkout's `git status --short` is empty and its tip is unchanged.

## Lint and commit

No file written in the checkout, so there was nothing to lint or commit.

## Verdict
verdict: PASS
tip: f2cbd33debf72fdc26e5039840905e81ecdb942e
