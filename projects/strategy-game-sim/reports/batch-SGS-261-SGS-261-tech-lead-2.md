# Tech-lead gate: SGS-261

Decision: no blockers, no untested hotspots. Opened the draft PR.

## PR

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/268, base `main`, new, head e238161019aeff8c5f3fe3ec79aed251cb7ee3da.

Merge risk: **low** - a revert fully undoes it, no public API, schema or config changes, no `criticalPaths` symbol is touched, and unit tests pin the rewrite, state and per-civ catalog choice.

Review focus: No hotspots: the `civ:` rewrite (`withCiv`) and the select state are pinned by table tests, and the per-text catalog pick is a one-line lookup covered by the auto-run and set-run tests.

## Reviewed

Range origin/main...sgs-261-page-civ-picker (6 commits), 16 files, +371/-55. Read the page, auto-run, use-auto-run, use-set-runs, search-add-to-set, build-input and civ-select diffs, plus civ-select tests and the acceptance spec. Checked INVARIANTS A1-A3 (no engine or data change; results unchanged), the PROJECT.md open questions (none), and the static props JSON-safety test (`civ-catalog.test.ts`).

## Notes (non-blocking)

- Set saves write `activeCatalog.dataPatch` for the set record; both civs share one game patch today, so the value is equal. It would need per-member patches if civs ever diverge in patch.

## Verdict
verdict: OPENED
pr: SGS-261 268 e238161019aeff8c5f3fe3ec79aed251cb7ee3da new
