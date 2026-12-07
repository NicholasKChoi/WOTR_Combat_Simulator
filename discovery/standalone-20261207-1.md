# Discovery: standalone, 2026-12-07

Window: since sha 648951e (marks alerts=0, ci=46521554987, issue=0); base tip a283b26.

## Checked
- CI: `gh run list -b main --limit 30` returned 5 runs, all `AoE4 data freshness`. One is new and failed (47934052067); the earlier four passed.
- Issues: `discovery.sh uncovered ... 0` exited 0 and printed nothing. `gh issue list` shows no open issues.
- Dependabot alerts: 403 (disabled for the repo), skipped. Outdated-dependency check: not run, because there are no alerts and the check is only for majors behind.
- New debt: no added TODO/FIXME/HACK/XXX lines in non-markdown diffs since 648951e.
- Lint drift: skipped. The scratch checkout and install are not cheap, and no lint-relevant failure was reported.

## Items

### 1. AoE4 data snapshot is stale against upstream (freshness check failing on main)
- Pipeline: standalone chore. Priority: medium. Confidence: standard.
- Evidence: run https://github.com/NicholasKChoi/WOTR_Combat_Simulator/actions/runs/47934052067 (scheduled run on a283b26, exit 1). The log says: "Snapshot is stale: English entries at e89f01e... differ from aoe4world/data at 4152ba7...". It lists changed entries: units crossbowman-3/4, demolition-ship-2, handcannoneer-4, longbowman-2/3/4, monk-3; buildings archery-range-2, council-hall-1, stable-2; technologies armored-hull-3, arrowslits-2, shipwrights-4. Nothing was added or removed. `data/aoe4-build-order/check-freshness.mjs` exits 1 on this by design, and the README's "Refreshing the snapshot" section gives the fix.
- Why it matters: the committed `data/aoe4-build-order/aoe4world/english.json` differs from upstream data, so simulator results may differ from the current game.
- Why only standard: the check is working as intended, so this is drift and not a defect. The refresh may change simulated numbers that users see, which could make it a milestone-sized change or a chore. The pipeline and priority are a judgment call. Related existing backlog item: "show and track the game patch" (no shared file or symbol, so no match under the intake rule).
- Not matched by any BACKLOG line, ticket or question.
- Note: the working tree has an uncommitted change to `data/aoe4-build-order/README.md` in the main checkout. I did not look at it, and the refresh ticket should account for it.

## Not work
- None.

## Watermarks
ci=47934052067 alerts=0 issue=0
