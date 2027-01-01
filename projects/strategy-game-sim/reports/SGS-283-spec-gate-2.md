# SGS-283 spec-gate

Ticket: `tickets/SGS-283-guide-check-command.md`. Feature, M21, risk standard. Base `origin/main` at 2c28757.
SGS-280 (Depends-on) has no branch yet, so its names were checked against its ticket and design/M21.md.

No blocking gap. The ticket can be built from the ticket, the code and the project files.

## What was checked
- `ticket-lint.py --graph --spec` printed nothing.
- `search/cli-run.ts`, `scripts/build-search.ts`, `format-time.ts`, `loadGameData` and `data.source.patch` exist as the ticket uses them. `scripts/guide-check.ts` and the `guides/` modules are new.
- Names and contracts match design/M21.md and the SGS-280 ticket (`compareGuide`, `GuideComparison`, `Guide`, `listGuides`, `GuideSummary`).
- No test found that pins the `package.json` scripts or a module list this ticket adds to.
- Docs: the three in Scope are the ones the change leaves untrue or incomplete.
- Risk `standard` is consistent: no `criticalPaths` symbol is touched, the new contract is specified by the design, and the estimate is 250 lines, not over 250.
- No overlap with SGS-281, SGS-282, SGS-284 or SGS-285 that would be thrown away.

## Notes
- `formatMinSec` (`lib/aoe4-build-order/format-time.ts`) handles only non-negative values: `formatMinSec(-22)` gives `-1:0-22`. Signed differences and negative means need the sign written separately from the formatted absolute value, or a plain seconds form. Criterion 1's early-difference test should assert the exact text.
- No criterion names the m:ss form that Scope requires for times. The criterion 1 test can assert it.
- Scope does not say what a mean reads when it has no simulated values (every checkpoint of a kind not reached, or a guide with no count checkpoint). Print a placeholder or omit it, not `NaN`.
- Criterion 8's process test runs from a temporary working directory. `--import tsx` then resolves from that directory, unlike the `build-search` tests, which use the repo root, so pass a resolved path for both tsx and the script. The temporary directory also needs `data/aoe4-build-order/guides/`, created by the test or by the script's file writer.
- The `ARCHITECTURE.md` "AoE4 build search" row says `scripts/build-search.ts` is the only file that reads files and `process.argv`. It is about the search modules and stays true in that sense. The new guide row should not read as contradicting it.
- A repeated `--guide` is not among the exit 2 cases. Treating it as a usage error would be the natural choice.

## Verdict
verdict: READY
