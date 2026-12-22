# SGS-271 ticket 8 (re-spec 2)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md

## Summary

"Ship the Abbasid Eco Wing 2TC build with its guide reference check and a browser proof of the wing age-up" (aoe4-build-order, M19, Feature, standard, about 5 business-logic lines, depends on SGS-266 to SGS-270). Re-spec 2 folds in the owner's answer to board Q192 (option A) and review 6 findings 2 and 3:

- Scope has a new paragraph, "The one added step". The build may carry `build mill` from a berry villager, returning to berry, placed right after the house. The paragraph says this is an owner-approved addition, that its position is the owner's choice, why it is needed (Fresh Foodstuffs is `producedBy` mill in the Abbasid snapshot), and that it is not tuning for the stop rule: Feudal is 241.07 s with 18 villagers with or without it. It also records that Fresh Foodstuffs keeps its 40% discount (owner) and that the first mill adds 800 food to the berry stock (design), and that no other off-list step may be added. The New data file and Stop rule paragraphs now refer to it.
- The New unit tests section gains a mill-position test. A new `(respec 2)` criterion requires that the step after the house is the mill from berry, returning to berry. It fails if the step is missing, moved, or built from or returning to another resource.
- The README entry in the docs Scope lists the mill as an approved addition not in the guide, with the reason and the note that its position is chosen. Criterion 11 now checks this and is tagged `(respec 2)`.
- The Playwright Scope paragraph and criterion 8 (`(respec 2)`) now require rendered text:
  - On the Eco Wing table view, the Economic Wing row's `step-kind-badge` reads `Age up`.
  - On the Dark Age control, no visible `step-kind-badge` reads `Age up` (count 0).
  - A `data-kind` check alone does not meet either. The mutation record needs one row per assertion. The Eco Wing row's break: `StepKindBadge` renders nothing for `age-up` while the row's `data-kind` stays. The control row's break: every `build` step is classed as an age-up. The control case's existing claim row must cite the new assertion.

I checked these facts on the branch tip 0698ca5: `StepKindBadge` in `components/apps/aoe4-build-order/step-annotation.tsx`, the `'age-up': 'Age up'` label in `STEP_KINDS` in `step-annotations.ts`, the mill step after the house in the build JSON, and the spec's two attribute-only checks.

A wording choice in the README. common.md's shipped-artifact hygiene keeps process history ("the owner decided") out of shipped docs. So the ticket asks the README to call the mill an "approved addition not in the guide" and give the reason, and does not name who approved it. The ticket records that it is owner-approved.

## Diagrams

None (single component, outside the core control loop; this did not change).

## Open questions

none (Q192 is answered and folded into the body).

## Overlap

None found; nothing changed since spec-gate 4.

## Self-check

Risk is standard, so spec-gate runs the item checklist. Item 2 and 11 searches: the only new names are the badge text and the mill step, both on the branch and covered in Scope. Item 17 does not apply: the mill is allowed by an explicit Scope rule, not as an exception to a rule stated elsewhere. ticket-lint `--graph --spec` at origin/main printed no errors or warnings.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md
risk: standard
questions: 0
