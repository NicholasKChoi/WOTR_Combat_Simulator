# Discovery: standalone, 2026-11-30

Window: base SHA 648951e27a38112ae1a0f30f2f959930e13698a0 (unchanged; origin/main is still that SHA after fetch).

## Checked
- CI on main: 4 runs listed, all `AoE4 data freshness`, all success. Newest id 46521554987 (on the base SHA) is new since the ci watermark and passed. No failure, no flake.
- Issues: `discovery.sh uncovered` printed nothing (exit 0); `gh issue list` shows no open issues.
- Dependabot alerts and outdated check: not rerun; no new alert source and the base did not move (last run: alerts disabled, 403).
- New debt: no TODO/FIXME/HACK/XXX added, base did not move.
- Lint drift: skipped; base unchanged since the last run, so no new warnings are possible.
- BACKLOG.md read first; nothing to duplicate.

## Items
None.

## Watermarks
alerts=0 ci=46521554987 issue=0
