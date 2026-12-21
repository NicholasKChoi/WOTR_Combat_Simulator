# Discovery: standalone, 2026-12-21

Window: 93ff44d..origin/main (10121424). Base SHA 10121424457c05747cffdd51810e84013a273261.

Checked:
- CI (main, 30 runs listed; only workflow "AoE4 data freshness", 7 runs): newest run 50870477653 (e418e0a) success; the one failure (47934052067) is older and fixed by later successes. Nothing after watermark 49475812295 failed.
- Issues: `discovery.sh uncovered` exited 0 and printed no numbers; no open uncovered issues.
- Dependencies: Dependabot alerts disabled (403), skipped. No outdated-major check run (no alert source; none reported).
- New debt: no TODO/FIXME/HACK/XXX lines added in the window.
- Lint drift: scratch checkout of origin/main, `npx tsc --noEmit && npm run lint:dup` exit 0, 0 clones. Scratch removed.

Items: none.

Watermarks: alerts=0 ci=50870477653 issue=0 sha=10121424457c05747cffdd51810e84013a273261
