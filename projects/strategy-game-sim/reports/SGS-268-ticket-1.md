# SGS-268 ticket report

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-268-wing-gating-grants.md`

## Summary

"Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units." Component aoe4-build-order, Feature, M19, risk high, about 120 business-logic lines. Depends on SGS-266 only. It is written against SGS-266's end state: `isAgeUpTech`, `advanceAge`, research `complete` calling it, `nextLandmark` naming a wing, and OpenAPI 2.13.0. This ticket adds its parts under 2.13.0 and does not bump the version.

Scope covers:
- two optional overlay fields, `techRequires` and `researchGrants`, as hand values, with load errors and the 12 plus 4 Abbasid rows from the design;
- the `research` wait detail (`techWait`, `waitReasonOf`, `waitTargetKey`, `waitDetailText`);
- the gate in `researchHandler` after the age check and before the building check, reserving nothing (Q8);
- grants through an engine-provided spawn member on `EngineState`, which avoids the `research.ts` to `simulate.ts` import cycle (Q9), with `resolveUnitEntry` tiers, popcap added past supply, and the completion order (Q10);
- the docs, OpenAPI variant, comments and existing-test rules.

Criteria cover:
- data and load errors;
- wait helpers;
- gate wait, release at the wing's completion instant, and order against the age and building waits;
- no reserve (observable through a non-villager producer order still paying);
- a wing never researched stays stuck;
- an unchanged path for ungated techs;
- grants (instant, tiers, past supply, per entry, convert and determinism);
- English deep-equal;
- the real-route plus OpenAPI check;
- the docs.

## Diagrams

One Mermaid flowchart in read, act and record phases (handler check order and research completion order).

## Facts that shaped the spec

- Fertile Crescent and Preservation of Knowledge are rejected at the base (cost effects), and Improved Processing and Grand Bazaar are rejected for their `unknown` effects. Simulation tests of the gate must use an accepted gated tech (`boot-camp`, `algebra`, `agriculture`, `city-planning`). The data test covers all 12 rows.
- `camel-rider` has no entry below age 3. The Feudal `military-wing-2` grant is safe because `advanceAge` runs before grants.
- `waitingOn`'s age wait fires first, so a gate wait only occurs when the age was reached another way. The criteria say so.
- Hand values are wrapped (`{ value, source, unverified }`) because `abbasid-data.test.ts` requires `source` and `unverified` on every `value` object. The test pins the hand-value count (9 at the base), so it needs the new count; SGS-267, SGS-269 and SGS-270 also change it, so the conflict is mechanical.
- Existing tests that pin the set of `StepWaitDetail` kinds are in `acceptance/aoe4-simulate-api-contract.spec.ts` (the variant list and the `DetailKeys` tuple). They are named in Scope as a rule with examples.

## Open questions

None (`questions: 0`). The engine spawn member's name is not in the design, and no other ticket uses it, so it is left to the implementer to name and record. No designer question is needed.

## Overlap and lint

- `ticket-lint.py --graph --spec` exits with warnings only: `sibling-overlap` against SGS-267, SGS-269 and SGS-270. They name the same files: `data.ts`, `data-schema.ts`, `rules/abbasid.json`, `docs/aoe4-build-order.md`, the READMEs, `abbasid-data.test.ts`, and for SGS-267 also `research.ts` and `simulate.ts`.
- These are left standing. The manager instructed not to chain on them, and the plan states the conflicts are mechanical: separate keys, separate paragraphs, and different functions in `research.ts` (`researchHandler`'s cost versus its gate and `complete`). The Depends-on is SGS-266 only.
- One `review-only` warning is on the docs criterion, which is intended (text no test can run).
- No scratch checkout was made (no `scratch` call, so no non-zero exit to report).
- Type is Feature as launched, with no change to the Chore or standalone rules.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-268-wing-gating-grants.md
risk: high
questions: 0
