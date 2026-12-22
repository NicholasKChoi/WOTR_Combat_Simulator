# SGS-269 ticket author, re-spec 1 (report 3)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-269-berries-no-boar.md`

## Summary

SGS-269, "Abbasid berry bonuses, and no boar (`forbiddenNodes`, `unavailable-node`)". It is a Feature in component aoe4-build-order, milestone M19, about 90 LOC, and depends on SGS-266. I folded in the one mechanical spec-gate gap from `reports/SGS-269-spec-gate-2.md`. The English-unchanged criterion used to be met by a comparison in the implementer's report. It is now `(respec 1)`: the existing English unit and acceptance tests (shipped builds' simulation results, the catalog, issue lists) pass with their assertions unchanged, and English `catalog.forbiddenNodes` is `[]`. The "report records" clause is gone. Scope is unchanged. The gap was tagged `[mechanical]`, so I applied its stated fix and searched the ticket for the same pattern. The only other reviewer-checked criterion is the docs criterion, which covers text no test can run and may stay review-checked, as spec-gate agreed. I appended `## Re-spec 1 - 2026-12-21`.

Diagrams: none (the ticket's "no diagram required" sentence stands).

Open questions: none.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>`: no errors. Two kinds of warning remain:

- `sibling-overlap` with SGS-267, SGS-268 and SGS-270. All four tickets depend only on SGS-266, and each adds its own fields, rows and doc sentences in different places of the shared files. Spec-gate report 2 reached the same conclusion: they can run in parallel. The one predictable conflict is the `toHaveLength` hand-value count in `abbasid-data.test.ts`, which the ticket already calls mechanical.
- `review-only` on the docs criterion. It covers doc text no test can run, so the review-checked form is allowed.

## Overlap

No ticket removes or replaces this ticket's code. The sibling overlap is described above.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-269-berries-no-boar.md
risk: standard
questions: 0
