# SGS-288 ticket report

File: `projects/strategy-game-sim/tickets/SGS-288-reference-behind-gain-steering.md`

Summary: "Measure a candidate against the reference: behind rejection, gain score, optimizer steering". It is a Feature in aoe4-build-order, milestone M22, risk high, about 400 lines of logic, and depends on SGS-286 and SGS-287.

- The new `search/reference.ts` holds `buildCurves`, `behindMeasure`, `gainOf` and `compareBehind`.
- In `score.ts`, `behind` becomes a rejection kind, `ScoreBreakdown` gains `behind` and `gain`, and a `gain` spec scores as gain minus the float penalty.
- In `optimize.ts`, the `Search` constructor simulates the reference once (free, not a candidate). `beats` gains the behind-only rules, and `SearchOutcome` gains `reference`, `leastBehind` and `leastBehindText`. `onCandidate` gets a curves argument and `onReference` is added.
- The `behind` case of `rejectionText` and the `REJECTION_NAMES` entry are written in final form, with an exported behind-text helper for the CLI ticket to reuse.
- The 13 acceptance criteria cover these areas, each naming the case a test must catch:
  - the unchanged no-reference path;
  - grid sampling;
  - spend and age behind cases, including tolerance S versus S+1;
  - gain;
  - `compareBehind` key order;
  - rejection precedence;
  - the single reference simulation;
  - steering and least-behind;
  - the callbacks;
  - the text entries.

Diagrams: a flowchart of the reference and candidate data flow, and a state diagram of the steering (none accepted, then has best).

Open questions: none.

Overlap and dependencies:
- SGS-287 edits `score.ts` (its `gain` guard) and `test-helpers.ts`, and SGS-286 edits `score.test.ts`. Both are in `Depends on`, so the sibling-overlap warning cannot fire. The lint run printed nothing.
- The ticket assumes SGS-287's end state: the `gain` spec has `spendTerms` `[]`, and the placeholder score of `-floatPenalty` is replaced here.
- Design rules for this ticket were fixed, so I made no design-level choices. The one rule I wrote beyond the design text is in the behind-text helper. For a feasible candidate with a shortfall inside tolerance, it names the first shortfall in age-then-spend order, and it returns `ahead` only when there is none. The design only says "`ahead` when feasible with no shortfall, else …".
- Docs: the markdown docs are left to the M22 docs ticket. The doc comments in `score.ts` and `optimize.ts` are updated here.

## Out-of-scope findings

None.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-288-reference-behind-gain-steering.md
risk: high
questions: 0
