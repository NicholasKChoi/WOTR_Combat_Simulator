# SGS-232 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-232-eng-1tc-sheep-run-out-idle-villagers.md`

Summary: Bug, aoe4-build-order, risk standard, about 60 lines (one JSON reaction step, one new unit test, repinned values, two doc paragraphs). No dependencies. Criteria: a new ungated unit test that fails at the base on ENG 1TC, the sheep check now running on ENG 1TC, no `farm-idle`, floors and cap kept, gold reaction still first, shifted tests listed, docs consistent.

Findings that shaped the ticket:
- The backlog's "~1800 s" is the horizon; at default inputs the sheep run out at about 617 s and the engine reports `node-depleted` severity `warning`, `idleVillagers: 8`.
- SGS-231 is integrated and already replaced the by-name exclusion with a step rule, so the sheep check skips ENG 1TC only because the build has no sheep reaction. Fixing the build makes the check run there. That check alone does not fail at base (it skips), so the regression test is a new ungated "no idle at any run-out through 1800 s" test, which fails at base on ENG 1TC (probed in a scratch checkout).
- Probe: appending a sheep reaction to `farm` causes `farm-idle` warnings (rejected). A reaction to `wood` kept every `builds.test.ts` check passing. Destination left to the implementer.
- The probe also showed five pinned tests shift: four ENG 1TC rows in `simulate-house-gate.test.ts` and `keeps every ENG 1TC start time` in `simulate-triggers.test.ts`. `acceptance/aoe4-simulate-api-triggers.spec.ts` asserts the last step is the gold reaction and pins a gold run-out time, so it is named in Scope. I did not run the acceptance suite. Scope states a rule plus examples.
- Scratch checkout `ticket-SGS-232` was removed.

Diagrams: none (single-component, no diagram required).

Open questions: none.

Type: launch Type Bug, written Type Bug.

Lint: `ticket-lint.py` reports no errors. It warns `sibling-overlap` with SGS-225, SGS-226, SGS-227 and SGS-228 on `docs/aoe4-build-order-ui.md` and `data/aoe4-build-order/README.md`. These are M14 tickets (high chain, needs_spec or spec_ready). They edit other sections (the Page paragraph, the Key results panel, build sets), while this ticket edits the prebuilt builds bar paragraph and the `english-1tc` README entry. I did not add a dependency so a standalone low-priority bug does not wait on the M14 chain; a rebase conflict, if any, is textual and small.

## Proposed docs item

Not applicable: `Docs:` names existing docs (`data/aoe4-build-order/README.md`, `docs/aoe4-build-order-ui.md`).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-232-eng-1tc-sheep-run-out-idle-villagers.md
risk: standard
questions: 0
