# SGS-290 ticket report (re-spec 1)

File: `tickets/SGS-290-cli-reference-loading-output-sample-template.md`

Summary: CLI reference loading, gain and behind output, least-behind no-best lines, and the sample template (aoe4-build-order, standard risk, ~180 LOC, depends on SGS-288, SGS-289, SGS-291). I fixed the one spec-gate gap. The sample-template test no longer pins recorded search output. Scope `examples.test.ts` and criterion 8 now assert properties of the best:
- the best exists and has no rejection;
- its `behind` is feasible and its `gain` is non-null;
- its score equals `gain` minus the float penalty (design Behavior rules "gain");
- its score is at least that of a budget-1 search at the start point;
- Feudal is reached by the constraint's deadline.

Criterion 5 now names the design's "CLI output" row for the line format, as the spec-gate notes suggested. I added a `## Re-spec 1` section.

The SGS-289 and SGS-291 dependencies stay. The ticket uses nothing from either, so they only delay it, but removing them was not part of the gap.

Checks: `ticket-lint.py --graph ... --spec` printed no errors or warnings. I made no scratch checkout. I did not run the mutation or command criteria, since none names a command.

Diagrams: the existing flowchart stays.

Open questions: none.

Overlap: none.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-290-cli-reference-loading-output-sample-template.md
risk: standard
questions: 0
