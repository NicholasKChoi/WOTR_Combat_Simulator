# SGS-282 spec-gate

Read at `origin/main` (2c28757). SGS-280 is `needs_spec` with no branch, so its guide format and comparison were read from its ticket (re-spec 1) and design/M21.md.

The ticket is ready. The earlier gap (the 3-4 TC page's closing line against "every step must start") is closed: criterion 3 and the Scope bullet name the exception, require a Military Wing step, and also rule out skipped steps.

## Checked

- Ticket lint: one `review-only` warning (criterion 4), judged under Notes.
- 3-4 TC page (read today): the closing line is on the 11:40 Castle entry and is the last thing the guide says, so no other guide step follows the excepted ones.
- Engine step statuses at the base (`not-reached`, `waiting`, `skipped`, `in-progress`, `completed`): "has started" can be tested from `result.steps`.
- Checkpoint counts: six and fourteen, matching Scope and design "Layouts".
- SGS-283 does not commit `summary.json`, and SGS-281 depends on this ticket, so no test or file overlaps.
- Not re-run: the Eco Wing API read and the draft 3-4 TC simulation. Their results are taken from SGS-282-spec-gate-2.md.

## Notes

- Criterion 4 (lint warning): fidelity to a live external page and the wording of `notExpressed` and `choices` cannot be proven by a test, so reviewer confirmation is acceptable.
- "A house every 10 pop": a house step that only makes room for villagers beyond what the run reaches serves the closing line. Any other house step has to start.
- Farms "when sheep run out": a reaction on sheep depletion never arms if the sheep last the whole run, which would fail criterion 3. The draft run in SGS-282-spec-gate-2.md had them run out at about 9:37.

## Verdict
verdict: READY
