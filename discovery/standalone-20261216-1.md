# Discovery: standalone, 2026-12-16

Window: 27aa0bb..59802ef (origin/main). Items: 0.

Checked:
- CI: `gh run list -b main --limit 30` returned 6 runs, all "AoE4 data freshness". Latest (49475812295, at the previous SHA) succeeded. The one failure (47934052067) is older than the `ci` watermark and was followed by successes.
- Issues: `discovery.sh uncovered` with watermark 0 exited 0 and printed no numbers, so no uncovered open issues.
- Dependabot alerts: disabled for the repo (HTTP 403), skipped. Outdated-dependency check not run (no alert source, no major-version signal).
- New debt: no TODO/FIXME/HACK/XXX lines added in code files since the last SHA.
- Lint drift: not run (not judged cheap; tsc plus jscpd). No new-since-last-SHA warnings known.

Watermarks: alerts=0 ci=49475812295 issue=0 sha=59802ef2480b7236d43c5df376ab3dd24f59ed10
