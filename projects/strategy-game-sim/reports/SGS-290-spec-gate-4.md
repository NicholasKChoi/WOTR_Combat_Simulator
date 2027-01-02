# SGS-290 spec gate (report 4)

The gap from report 2 is closed. The re-spec replaced the pinned gain and score values with properties of the best: it exists and has no rejection, `behind` is feasible, `gain` is non-null, and score equals `gain` minus the float penalty. The score is also at least the budget-1 start-point score, and Feudal is reached by the deadline. Criterion 5 now names the design's "CLI output" row.

## Notes

- `ticket-lint.py` printed no errors or warnings.
- I re-checked these claims against `origin/main`:
  - `templateOf` is imported from `./test-helpers` in `examples.test.ts`.
  - `scoreAt` exists in that file.
  - `noBestLines(outcome)` and `FetchLike` exist in `cli-format.ts` as the ticket describes.
- The SGS-289 and SGS-291 dependencies are unused by this ticket. They only delay it, and removing them is optional.
- I made no scratch checkout and ran no commands from the criteria. Everything I checked was a file read.
- Risk `standard` still fits. No `criticalPaths` symbol is touched.

## Verdict
verdict: READY
