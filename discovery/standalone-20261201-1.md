# Discovery: standalone, 2026-12-01

Window: base main at 648951e (unchanged since the last run; confirmed with `git ls-remote origin refs/heads/main`).

## Checked
- CI on main: `gh run list -b main --limit 30` returned 4 runs, all `AoE4 data freshness`, all success; newest id 46521554987 (the watermark). No new run.
- Issues: `discovery.sh uncovered ... 0` printed nothing; `gh issue list --state open` returned no open issues.
- Dependencies: Dependabot alerts disabled (HTTP 403), skipped. Outdated-major check not run: no base change and no alert.
- New debt: no commits since the last SHA, so no added TODO/FIXME lines.
- Lint drift: skipped, base unchanged since the last run, so nothing can be new.

## Items
None.

Note for the manager (not an item): Q161 is answered B and asks for a backlog chore to fix the `builds.test.ts` `it.runIf` predicates (13 tests skipped on build names '1TC'/'King'). No BACKLOG.md line covers it yet. Discovery did not file it because it comes from an owner answer that the manager routes.

## Watermarks
alerts=0 ci=46521554987 issue=0 sha=648951e27a38112ae1a0f30f2f959930e13698a0
