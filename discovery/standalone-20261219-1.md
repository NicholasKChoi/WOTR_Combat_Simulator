# Discovery: standalone, 2026-12-19

Window: 53133dbb061795bc0e9e0bc916b8d0e5d92288ce..origin/main (origin/main is still 53133db; `git fetch` failed on a gh scope message, so the local ref may be stale).

## Checked
- CI: `gh run list -b main --limit 30` returned 6 runs, all "AoE4 data freshness". The newest is 49475812295 (success), equal to the watermark. No run after it. The one earlier failure (47934052067) was followed by later successes.
- Issues: `discovery.sh uncovered ... 0` exited 0 and printed nothing. No open issues exist.
- Dependabot: 403, alerts disabled for the repo. Skipped. Outdated-dependency check not run: no new signal, no alerts.
- New debt: no commits since the last SHA, so nothing to scan.
- Lint drift: skipped, base unchanged since the last SHA.

## Items
None.

## Watermarks
ci=49475812295 alerts=0 issue=0 sha=53133dbb061795bc0e9e0bc916b8d0e5d92288ce
