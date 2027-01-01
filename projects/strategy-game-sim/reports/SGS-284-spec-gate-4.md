# SGS-284: spec-gate report

Ticket: `tickets/SGS-284-fit-gather-and-walk-numbers.md` (re-spec 1)

The ticket is ready. All nine gaps in `SGS-284-spec-gate-2.md` are closed in Scope or in a criterion. The fit procedure is now deterministic, and the likely high-risk failures have tests: fit evidence, exception values, frozen guide builds, production floors and the tolerance itself.

Read at `origin/main` 2c28757. SGS-280 to SGS-283 have no code at the base, so their end state comes from their ticket files. `ticket-lint.py --graph --spec` exits 0 with no output. No test or trial fit was run, and no scratch checkout was made.

## Notes

- Step 3: the bar list in parentheses leaves out the Spear/Longbow assertion in `builds.test.ts` that the men-at-arms `time` trigger (681 s) is at or after Castle. If slower numbers push Castle past it, treat that assertion as one of the build's bars and retune the trigger. The Docs line about that trigger already expects this.
- Step 1: "a page that states the value and its patch" does not say the patch must be current. A page for an older patch should not replace a newer value (berry is 0.69 since 12.0.1974, 0.66 before).
- Step 3 and Docs: if a search template's non-guide part has to change, the Search templates section of `data/aoe4-build-order/README.md` describes those parts and should be checked too, not only "Prebuilt builds".
- Step 2: "equal sums" and "strictly lower" compare sums of fractions over 15, 30, 1 and 2. The fit script and the criterion 2 test are safer summing in integer thirtieths for seconds and halves for villagers, or comparing with a small epsilon, so rounding noise does not pick a change.
- SGS-280 and SGS-282 are still `needs_spec` in TASK-GRAPH.md. If their re-spec changes `compareGuide`, the checkpoint lists or `guides.test.ts`, check this ticket against them again.

## Verdict
verdict: READY
