# SGS-244 ticket report 1

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-244-delete-conditional-prebuilt-build-tests.md

Summary: "Delete the conditionally skipped per-build tests in builds.test.ts", Chore, component aoe4-build-order, Milestone none, Risk low, about 0 business-logic lines (test-only deletion). Scope deletes the six `it.runIf(CHECKS[...](build))` tests, the `CHECKS` table, the `build check predicates` describe that only guards it, and the helpers and imports that become unused. Every test that runs for all builds stays unchanged. Criteria: the verbose vitest run of the file reports no skips, remaining tests keep their assertions, `npm test`, tsc and lint:dup pass, and the report states the coverage drop.

Notes:
- At origin/main the gating is the `CHECKS` table (the working tree of the main checkout still shows older inline `build.name.includes(...)` predicates). The ticket follows origin/main. The six test names match the SGS-240 suite report.
- Depends on: none. SGS-240, SGS-241, SGS-242 and SGS-243 mention `builds.test.ts` only as assertions that stay unchanged, and none edits it. The first lint run warned `sibling-overlap` with SGS-240 and SGS-241 on the data README, because the ticket named it in the docs search note. I reworded the note to say the README is not edited here, and the final lint is clean (exit 0).
- Chore check: deleting these tests drops the per-build assertions for the builds that matched (the 1TC and King builds). No remaining assertion changes. This is the owner's decision (Q173), and a criterion has the implementer's report say so.
- Self-check for a low ticket, spec-gate items 1-15 and 17: not run item by item. I did the searches behind items 2, 11 and 17. No other test, doc, or comment names the deleted code, and the data README's mention of `builds.test.ts` (production floors) stays true. No diagram, open questions, or invariant exceptions.
- No scratch checkout made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-244-delete-conditional-prebuilt-build-tests.md
risk: low
questions: 0
