# SGS-271 spec gate (run 2)

ticket-lint at origin/main: no errors, no warnings. Base read at origin/main; the Depends-on tickets (SGS-266..270) are draft and not integrated, so contract names were checked against `design/M19.md` only.

## Notes

- Items 1, 3 to 12 and 14 to 17 pass. Risk `standard` is consistent (a data file, a registration, tests, docs). Scope names real files (`builds.ts`, `builds.test.ts`, `acceptance/aoe4-abbasid-shipped-build.spec.ts` lines 11 to 17, the docs lines for "five prebuilt builds" and "Dark Age opening, so it does not run the long-horizon bars"). The README `Prebuilt builds` sentence "The Abbasid build is a Dark Age opening and meets its own bar" (data README line 86) is the one the ticket targets.
- Item 13: the design (M19.md line 173, 222) matches the ticket's tolerance, the source URL and the stop rule. No Chore mislabel (Type is Feature).
- Page specs that read `listBuilds()[0]` or `[1]` are unaffected by appending. `aoe4-step-annotations` `openLongestBuildTable` picks the build with most steps; the English builds have 377 to 548 lines against about 53 for the Dark Age build, so the new build will not become the longest.

## Spec gaps

- Acceptance criteria / Scope "Tests that this change inverts" - the search for tests the new build touches covers only page specs and the two inversions. Unit tests that loop over every shipped build and will now run the new build (an age-up research step, Golden Age and the berry rules) are not listed: `lib/aoe4-build-order/simulate-skip.test.ts` ("shipped presets", no skipped step), `simulate-series.test.ts` (balance and non-negative integer series per prebuilt build), `simulate-repeat.test.ts` (one timing per written step), `simulate-wait-details.test.ts` (wait details add up at 1200 s, and the offers-recording test), `simulate-api.acceptance.test.ts` (200 and equal to the engine), `schema.test.ts` and `saved-builds.test.ts` (accept each shipped build). An implementer would not know these are expected to pass, or to be run alone. Fix: add these test files to the list the implementer runs alone and reports, and say an assertion the new build breaks gets the new expected value only where it is a per-build count or position, while a failure that points at an engine rule goes to the stop rule. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
