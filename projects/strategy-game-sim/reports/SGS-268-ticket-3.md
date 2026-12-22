# SGS-268 ticket author (report 3, re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-268-wing-gating-grants.md`

## Summary

SGS-268, "Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units". Component aoe4-build-order, M19, Feature, risk high, about 120 business-logic lines, depends on SGS-266. I folded in both mechanical gaps from `reports/SGS-268-spec-gate-2.md`:

- Grants per entry, `(respec 1)`: I dropped the claim that the grant "follows the age advance", which no test can observe. The criterion now names the observable case: a Feudal `military-wing-2` completion advances the age to Castle and adds its camel riders at that same completion instant.
- English is unchanged, `(respec 1)`: I dropped the report-recorded base-versus-head comparison. The criterion now rests on two things: every pre-existing English test keeps its assertion, and the first criterion's loading test asserts that English `GameData` has no `techRequires` or `researchGrants`.
- Scope, Grants paragraph: it now says the completion order is a docs statement only, because `resolveUnitEntry`, `recordUnits` and `spawnUnit` do not read `state.age`. This applies the pattern behind gap 1, so no test pretends to pin the order. Scope also adds the gate's note about criterion 96: shipped Abbasid `upgradeTargets` is `{}`, so that test builds its own `GameData` with `buildGameData` over a copy of the Abbasid civ data with an `upgradeTargets` row added.
- I appended `## Re-spec 1 - 2026-12-21`.

Pattern search: I found no other criterion that rests on an ordering no test can observe or on a report-recorded comparison of runnable code. The remaining "the implementer records" clauses are a test-pinned count and a member name, not proof by report.

Diagrams: unchanged. The ticket still has its existing Mermaid diagrams (it changes the research step's read, act and record path).

Open questions: none.

Overlap: none of the other open tickets removes the code this one extends.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main` printed no errors. Two kinds of warning stand:

- `sibling-overlap` with SGS-267, SGS-269 and SGS-270. Their edits are additive rows, fields and paragraphs in the shared data, schema and doc files. Spec-gate 2 judged that no Depends-on is needed, and the `abbasid-data.test.ts` count conflict is mechanical.
- `review-only` on the docs criterion. It covers doc text, which no test can run, so the review-checked form is allowed.

Self-check: skipped, because the ticket is `high` risk and spec-gate runs it.

Checkouts: none made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-268-wing-gating-grants.md
risk: high
questions: 0
