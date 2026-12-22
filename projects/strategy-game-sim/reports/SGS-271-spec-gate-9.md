# SGS-271 spec gate 9

Ticket: `tickets/SGS-271-eco-wing-2tc-reference.md` (Re-spec 2), base `origin/main`, risk standard.

ticket-lint printed no errors or warnings.

## Checks

- Grounded scope: `StepKindBadge` (`components/apps/aoe4-build-order/step-annotation.tsx`) renders `STEP_KINDS[kind]`, which is `Age up` for `age-up`, with `data-testid="step-kind-badge"`. `StepRunCell` renders it in every table row, and `step-table.tsx` sets `data-kind` on the row separately. This matches the ticket's claim that `data-kind` alone does not prove the badge.
- Both mutation breaks can fail the assertions. `StepKindBadge` rendering nothing for `age-up` leaves the row `data-kind` intact. `stepKind` returns `age-up` for any `build` step, so the Dark Age House of Wisdom row would render an `Age up` badge.
- The Eco Wing step is `research economic-wing`, and the Abbasid catalog's `ageUpTechs` carries the wing techs, so its badge is `Age up`. The legend row has no `step-kind-badge` testid, so the control count of 0 is not disturbed by it.
- The branch tip builds the mill right after the house, consistent with the new criterion.
- Tests that depend on build position or count: the new build is appended after the Dark Age opening, so `listBuilds()[0]` and `[1]` users are unaffected. The only position or last-build assertions are the two `acceptance/aoe4-abbasid-shipped-build.spec.ts` ones (`SHIPPED[0]`, `.at(-1)`) and the `builds.test.ts` test, all named in Scope.
- Stale docs: `docs/aoe4-build-order-ui.md` lines 266 and 271-272 ("five prebuilt builds", "Abbasid prebuilt build is a Dark Age opening") and `data/aoe4-build-order/README.md` line 86 ("The Abbasid build is a Dark Age opening and meets its own bar"). All are in Scope. The Dark Age README entry at line 206 is left to SGS-266, as the ticket says.
- Open questions: none. The mill question is answered and recorded in Scope.
- Item 17 (rule exceptions): none added.
- Item 16 does not apply (standard risk).

## Notes

- Criterion 9's clause "with it missing the Fresh Foodstuffs step and the second town center do not start" is a consequence the unit test cannot exercise directly. The positional test plus the started-and-not-stuck test cover it, so this is not a gap.

## Verdict
verdict: READY
