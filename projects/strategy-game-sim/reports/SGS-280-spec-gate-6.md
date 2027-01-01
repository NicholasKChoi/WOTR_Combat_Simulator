# SGS-280 spec-gate report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md`

The ticket is ready to build. The three gaps from the last spec-gate run (`SGS-280-spec-gate-4.md`) are closed:

- The sample-on-`at` case is in the checkpoint-kind criterion.
- The matching step that never reaches its event is in the same criterion.
- Lookup after a repeated step is covered for measured `building` and `tech` values and for the `building`, `tech` and `unit` causes.

Checked at `origin/main` 2c28757:

- `ticket-lint.py --graph --spec` exits clean.
- The symbols Scope relies on exist with the behavior it states: `checkBuildOrder`, `buildOrderCatalog`, `resolveSimInputs`, `buildOrderShape`, `VILLAGER_ID`, `StepTiming.source`, `BuildOrderCatalog.landmarks` and `ageUpTechs`, and `expandRepeats`. `checkBuildOrder` rejects a `time` trigger on a reaction step.
- The directory listings in `lib/` tests read `builds/` and `search/` only. None reads `guides/`.
- The three likely review hotspots each have a criterion with a failing test: measuring checkpoints, status against tolerance, and circularity cause selection.

Not re-checked this run: the live guide's counts. The last run read them from the API and they matched Scope.

## Notes

- Non-reaction steps start in list order, so the repeated-step rule 3 test can only tell the two lookups apart when the `result.steps` entry at the cause's build index never started. A reaction step whose node never runs out, or a skipped step, placed there does that.
- Only `building` names the "`completed` read as `started`" break. A `tech` row for each `event` value is worth writing.
- An inline test with an exception that is over the default but within `value`, asserting `problems` is empty, would catch a line emitted for every exception. A `not-reached` checkpoint with an exception should get no "within the default" line either.
- A `build` step with `repeat: 2` satisfies `instance` 2 with no "fewer copies" line. A test row for this is worth adding.
- An `age` 3 checkpoint test would show that the reached age is looked up by its number.
- No criterion asserts `autoHouses: false` for `english-1tc`, so review should check the JSON against the guide's house steps.

## Verdict
verdict: READY
