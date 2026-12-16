# SGS-248 ticket re-spec 4

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md

## Summary

SGS-248 "Score build-search candidates and run the seeded optimizer" (aoe4-build-order, M16, high, ~360 LOC, depends on SGS-247 which is integrated). Re-spec 4 folds in the review-10 spec gap: a float window that holds no sample (`parseSearchTemplate` accepts any `from < to <= duration`, for example 0:01 to 0:04) made `scoreSearchResult` average over nothing, giving NaN averages, penalty and score, and `searchBuilds` then kept the NaN candidate as `best`. I chose option (b). Option (a), rejecting the window in the parser, is the more natural home, but it is not clearly better. It would edit `lib/aoe4-build-order/search/template.ts`, which SGS-247 owns and which is already integrated, so it would break this ticket's new-files-only Scope. Option (b) also shows the fault plainly: every candidate's log line carries a reason that names the window.

What changed:
- **Scope, new "Empty float window" bullet.** When no sample of `result.times` falls in `[floatFrom, floatTo]`, `scoreSearchResult` rejects the result as `{kind: 'invalid', reason}`. The reason names the window; the wording is left to the implementer. Every float average and `floatPenalty` is 0, `score` is null, and `spendTerms`, `endFloat` and `ages` are still read from the result. No breakdown field is ever NaN. The check reads the result's own `times`, not a 5 s constant. The parser stays unchanged.
- **Scope, "Several rejections".** `invalid` (the empty window) comes first, ahead of `age` and `stall`.
- **New criterion (respec 4).** It covers the empty-window breakdown, including that no field is NaN. A window holding exactly one sample is accepted. Through `searchBuilds`, such a template ends with `best: null` and `bestText: null`, with every candidate `invalid`.
- **Rejection-order criterion (respec 4).** An empty window plus a failing age reports `invalid`.
- **History.** I appended `## Re-spec 4 - 2026-12-15`. The work on the branch at 10f52f9 still stands. Only the float window rule in `search/score.ts` changes, plus new test cases in `score.test.ts` and `optimize.test.ts`.

Diagrams: the existing optimizer state diagram is unchanged. The fix adds no transition: an empty-window candidate is an ordinary rejected candidate.

Self-check: not run, because the ticket is `high` and spec-gate runs items 1 to 17.

Searches:
- No existing test, doc or source comment names `scoreSearchResult` or the float window outside SGS-247's parser and tests. `template.test.ts` stays unchanged, since the parser is not touched.
- No rule exception is introduced.

Lint: `ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main` exits 0 with no warnings. The first run flagged a short path `search/template.ts`; I fixed it to the full path.

## Design doc correction (for the designer or manager to apply to design/M16.md)

I did not edit the design. These are the exact replacement texts.

1. In Behavior rules, replace the row

   `| score | no samples in the float window | Cannot occur: the window is validated `from < to ≤ duration`, and samples are every 5 s. |`

   with

   `| score | no samples in the float window | The template accepts any window `from < to ≤ duration`, so a window between two 5 s samples (for example `0:01` to `0:04`) holds no sample. `scoreSearchResult` then rejects the candidate as `invalid` with a reason naming the window; every float average and the float penalty are 0, never NaN, and the other terms are read from the result. Every candidate of such a template is rejected, so the search ends with `best: null`. |`

2. In Contracts "Score (M16.2)", after the bullet "Each float average is the mean of the `floating[r]` samples with `from ≤ times[i] ≤ to`.", add the bullet:

   `- A window that holds no sample rejects the candidate as `invalid` (reason naming the window), with every float average and the penalty 0.`

## Out-of-scope notes from review 10 (not folded in, as instructed)

- `searchBuilds` does not cap `options.budget`. That cap belongs to SGS-249 (the CLI's `--budget`), which should check it against the parser's 1..20000 bound. SGS-249 is `spec_ready`, and its ticket does not state this yet. The manager may want to send it to the SGS-249 ticket author.
- The `parsed()` helper in `optimize.test.ts` copies `template()` from `template.test.ts`. A shared test helper is a BACKLOG item, not this ticket.
- SGS-249 writes `docs/aoe4-build-order-search.md` from design/M16.md and the code. Once the corrected design row lands, its scoring section should mention the empty-window rejection. No change to the SGS-249 ticket is needed, because it already sources the rejection rules from the design.

## Open questions

none

## Overlap

There is no overlap with open tickets. SGS-247, the parser owner, is integrated and stays unchanged.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md
risk: high
questions: 0
