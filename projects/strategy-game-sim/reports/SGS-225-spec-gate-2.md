# SGS-225 spec-gate report 2

Checked at `origin/main` plus the SGS-221..224 ticket end states. `ticket-lint.py`: no errors, one `review-only` warning on the docs criterion (line 104). The text is a doc, so reviewer confirmation is allowed.

## Notes

- Grounding holds. The base files the ticket names exist (`build-query.ts`, `build-library.ts`, `build-input.tsx`, the page, `loadNamedBuild`, `namedEntry`, `LOAD_ERRORS`, `CHOOSE_ERRORS`, `confirmDiscard`, `withRereadMyBuilds`). The dependency names match SGS-224 (`loadBuildSet`, `readMySets`, `MY_SETS_STORAGE_KEY`, `MySetEntry`), SGS-222 (`useSetRuns`) and SGS-223 (`ChartRun`, `RUN_STROKE_DASH`, `runs`, `activePosition`). The Contracts agree with `design/M14.md`.
- `loadNamedBuild` returns `{status: 'ok' | 'not-found' | 'failed'}`, while `loadBuildSet` returns `{ok, ...}`. The ticket already maps each correctly.
- `page-help.tsx` "Save and links" says "Opening a link loads that build; choosing a template or one of My builds loads it in place". It is not false after this ticket, only incomplete. SGS-223 also edits page-help, so leaving it is fine.
- The LOC estimate (370, page ~140) looks low for the page behaviors listed. It is still under 400, so I raise no gap. If the implementer lands above 400, split the picker and docs.
- Risk `high` is not understated. The A1 to A3 invariants are untouched, and no `criticalPaths` symbol is hit. The data-loss paths (discard guard, secret of the active member) are the hotspots checked below.

## Spec gaps

- Scope "set-open.ts" run-list rule and SGS-223's contract - SGS-223 requires `activePosition` to name one of `runs`. In the interval after a member switch, while the shown result belongs to the previous member, the active member's run is absent from `runs`. The ticket leaves what is drawn to the implementer and never says what `activePosition` is then. The implementer would guess (the previous position, the lowest position, or skip `Results`), and SGS-223's rule could fail at runtime. Fix: state the rule for the interval, for example that `activePosition` always names a position present in `runs`, and what happens when `runs` would be empty. Add a unit case on the run-list function for it (the three cases in criterion 92 plus a non-active-only `runs`).
- Acceptance criteria, item 16 hotspot (late replies) - Scope says "an aborted open (a later choice, unmount) drops its late replies and sets no state" and "a new choose aborts one in flight". Criterion 90 covers only an abort before the set loaded, in the open function. No test fails if the page applies a late reply, which would open a set over the newer choice, or if an abort after the set loaded still starts member requests. Fix: add a criterion for the abort after the set loaded (no member request starts, or its result is droppable). Add a spec criterion that holds one set's reply, chooses another entry, releases the late reply, and asserts the page shows the newer choice and the late set is not opened. [mechanical]
- Acceptance criteria, item 16 hotspot (Save copy in flight) - Scope: "A Save copy whose input changed while it was in flight only adds the entry, as today, and leaves the set open." No acceptance criterion covers this case. Criterion 98 covers only the plain Save copy and Save version cases. Fix: add a criterion (spec or page-level unit test) that a Save copy whose reply lands after the active member's text changed adds the entry, keeps the picker and `?s=`, and does not select the copy. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=2
