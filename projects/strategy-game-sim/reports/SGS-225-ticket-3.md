# SGS-225 ticket report 3 (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-225-open-build-set.md`

## Summary

"Open a build set by link or from the select, switch members, and draw every member's run" (aoe4-build-order, M14, Feature, risk high, LOC 390, up from 370). Depends on SGS-221, SGS-224, SGS-222 and SGS-223 (none integrated). I re-specced it for the three gaps in `reports/SGS-225-spec-gate-2.md`. It still covers M14.1, M14.2 and M14.4. Diagram: the existing state diagram is unchanged. Open questions: none. No new overlap with other tickets.

## Findings folded in

1. **Untagged: `activePosition` while the shown result belongs to another entry.** Cause: the ticket left this interval to the implementer and did not check it against SGS-223's rule that `activePosition` names one of `runs`. It also missed that the page computes `activeStep`, the step annotations and `dimmed` from the auto-run's `result` (`pages/apps/aoe4-build-order.tsx` at origin/main: `buildAnnotations`, `resultsStale`, and `Results` rendered only when `result !== null`). The ticket now states one rule:
   - The run at `activePosition` is always the auto-run's shown result.
   - When the shown result's `selected` key names a member, the result is drawn at that member's position and that member's `useSetRuns` run is left out.
   - The other members' `ok` runs join it.
   - When the shown result belongs to no member, or there is none, the run list is empty and the page renders no `Results`, as it does today before the first result.
   - Criterion 92 is rewritten as `(respec 1)`. It covers the three shown-result cases plus other members' runs being `ok` while the run list is empty. A test fails if `activePosition` names a position missing from `runs`, if the shown result is listed under the wrong member, or if a member is listed twice.
2. **[mechanical] Late replies.** I added two `(respec 1)` criteria:
   - Open function: an abort while member replies are held resolves to the droppable result, never an opened set, and every member loader receives the aborted signal.
   - Browser spec: the select and picker are disabled while the set GET is held. Leaving the page then aborts the set request, makes no member GET afterwards, and logs no error. Leaving while the member GETs are held aborts each one with no error.
   - Deviation from the gate's suggested spec: the gate asked for a spec that holds a set reply and then chooses another entry. The page cannot do that today. At origin/main the select is disabled while `busy` (`initialLoadInFlight || choosing`), and the picker is disabled during a load too. So the newer-choice abort is defensive, and the unit test on the open function's droppable result covers it. Scope now says this under "Out-of-range outcomes".
3. **[mechanical] Save copy in flight.** I added a Scope bullet, "Saves in flight", and a `(respec 1)` spec criterion: a Save copy whose reply is held while the editor text changes adds the copy, keeps the select on the set entry, and keeps the picker and `?s=`.
   - Pattern search: the same save-in-flight pattern applies to Save version, where the reply can land after a member switch. I added it to Scope and as a `(respec 1)` criterion: that member's loaded text is updated and `?s=` stays.

## Spec-gate self-check

Skipped: the ticket is `high`, so spec-gate runs the check.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main`: no errors. One warning stands: `review-only` on the docs criterion (`docs/aoe4-build-order-ui.md`). It covers doc text, which no test can run, and spec-gate 2 accepted it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-225-open-build-set.md
risk: high
questions: 0
