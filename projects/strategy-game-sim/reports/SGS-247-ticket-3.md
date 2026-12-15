# SGS-247 ticket (re-spec 1)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-247-search-template.md

## Summary

SGS-247 "Parse and expand build-search templates" (aoe4-build-order, M16, Feature, high risk, LOC estimate 500 kept as one unit, Depends on none) was re-specced to fold in both gaps from `reports/SGS-247-spec-gate-2.md`:

- Untagged gap (paste message line numbers). I checked origin/main. `textToBuildOrder` messages quote output lines in two forms. The first is the leading `line N: ` label (`parse-text.ts` `parseBuildOrderText`; `schema.ts` `located` through `issue`). The second is the trailing `… is already researched by line M` that `schema.ts` `toOrderIssue` appends from the `earlier` param of `crossStepProblems`. `text-to-build.test.ts` already pins `line 3: wheelbarrow is already researched by line 2`. These are the only two forms. Scope now says every `line N` a paste message names is rewritten to its template line through `lineMap`, and names both forms as the sites at the base. A new `(respec 1)` criterion covers it: a template with a directive or comment line ahead of the body that researches the same tech on two body lines. The test fails if either number is left as an output line.
- Mechanical gap (design-table rules). Scope Grammar now lists each design rule as a `directive` issue on its `#search` line: the hole-name pattern; a float weight that is a decimal >= 0, with 0 and 2.5 accepted; float `from >= to` and `to` past the duration; and an `age` other than 2, 3 or 4. An explicit `score` or `float` line that breaks the duration is reported on its own line wherever the `duration` line sits. A default window that breaks it is still reported on the `duration` line. Criterion 3 gets the `(respec 1)` rows.
- From the gate's Notes:
  - Hole names are now stated case-sensitive, with a `(respec 1)` row in criterion 4.
  - The LOC estimate counts "the ten `#search` forms of the design table" instead of thirteen.
  - `#end` with trailing tokens stays unspecified, as the gate allowed.

Appended `## Re-spec 1 - 2026-12-15`. No branch exists, so no branch work is affected.

Diagrams: none. The ticket keeps "no diagram required" because it touches one component outside the core control loop.

Open questions: none. Neither gap was tagged `[owner]`.

## Lint

`ticket-lint.py --graph … --spec /home/choin/git/WOTR_Combat_Simulator origin/main`: no errors. Four warnings stand:

- `sibling-overlap` with SGS-246 on `model.ts`, `schema.ts`, and now `parse-text.ts`. Scope names `parse-text.ts` only as a pointer to where the line label comes from. SGS-247 creates new files only and imports from these three files without editing them. SGS-246 adds a `skip after` field, a suffix and a result status, and does not change the `line N` label forms, so the rewrite rule still holds once SGS-246 merges. The two tickets can run in parallel. Spec-gate round 2 judged the same about the first two files.
- `loc` 500: the estimate explains why this is one unit (the block tree and evaluator are shared by parse and expand). Spec-gate accepted it.

Spec-gate self-check items: skipped, because the ticket is `high` and spec-gate runs them. Searches for items 2, 11 and 17 found nothing new:
- No existing test or doc names the search module.
- The new rules add no exception to another rule.
- `schema.test.ts` and `text-to-build.test.ts` pin the label forms but stay untouched, since this ticket changes no existing file.

## Overlap

None beyond the read-only SGS-246 overlap above. SGS-248 reads `ScoreSpec.floatWeight` and now gets a decimal weight >= 0 (0 allowed), which matches what the gate said SGS-248 relies on.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-247-search-template.md
risk: high
questions: 0
