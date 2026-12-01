# SGS-223 review 9

- Ticket: SGS-223 (charts take 1-3 runs). Type Feature, risk standard, milestone M14.
- Branch `sgs-223-charts-take-runs`, tip `95b9efe269de2e5164bb0ac52eee1285e47d66c8`, base `origin/main` (not stacked).
- Delta mode: review 7 bounced tip `4f12ed84ac68ffa5e60026922d5b379335a73b55` with five Required fixes. Reviewed `git diff 4f12ed8..95b9efe` (one commit, 3 files: `acceptance/aoe4-chart-views.spec.ts`, `components/apps/aoe4-build-order/chart-rows.ts`, `docs/aoe4-build-order-ui.md`) and checked each Required fix.
- Scratch: `worktrees/review-sgs-223-charts-take-runs`.

## Blocking findings

None.

## Required fixes from review 7

1. `docs/aoe4-build-order-ui.md:130`: landed word for word. The sentence now reads "On both charts each run that reached the cap has one mark, ...". The rest of the sentence is unchanged: one mark per run, `data-run`, the run's dash, label only on the run being edited, and the `Population cap <m:ss> (<position>. <name>)` title. This matches `timeMarksToDraw` (`line-chart.tsx`), which draws a mark for every run whose cap is not null.
2. `docs/aoe4-build-order-ui.md:204`: landed word for word ("when a new run changes the game's length the window is cut to the new length"). The list before it still includes "a pin or unpin" among the things the window survives, and that matches the page, where a pin changes no chart.
3. `chart-rows.ts:27`: `RUN_KEY_PREFIX = /^m\d+:/`. It has two users, `seriesKeyOf` at :87 (offset lookup) and :109 (`wholeNumberAxis` hidden filter). Both now strip any `m<n>:` prefix that `runKey` produces, so the run count lives only in `RunPosition`/`RUN_STROKE_DASH`. No series key in the data starts with `m<digits>:`, and `chart-rows.test.ts:194-197` still passes (it calls `isLineHidden`, which does not use the prefix).
4. `acceptance/aoe4-chart-views.spec.ts:248-257`: restored. `foodPathData` (:84) reads `path[data-series="food"]`'s `d` with one `readLayout` on `chart(page, RATES)`. It runs in Rate after `toHaveCount(1)` (:251), so `ratePath` is a string and not `undefined`. It runs again after the Villagers label shows (:255-256), and :257 asserts the two differ. The lines use `isAnimationActive={false}` (`line-chart.tsx:239`), so the second read is the settled path and not a value in the middle of an animation. Production break: `results.tsx:78` `gatherRatesSeries(gatherRatesView, run)` -> `gatherRatesSeries('rate', run)`. Before the click the path is the food rate path; after it, the path would still be the food rate path, so :257 fails. The implementer recorded this break (R1) failing at :257, and the baseline passing (11 passed).
5. Mutation rows: re-recorded. `chart-rows.test.ts:280` cites B12 `chart-rows.ts:82` failing :285, which is inside the test (280-286). `line-chart.test.ts:136` cites T5 `line-chart.tsx:401` failing :137, which is inside the test (136-138). The new `at` line is quoted.

## Mutation record check

- Full range (`mutation-items.sh <scratch> origin/main`): `at 95b9efe269de2e5164bb0ac52eee1285e47d66c8 911fcbbaf06ed6cc`. This equals the hash quoted in `SGS-223-implementer-8.md` Mutation checks. No acceptance-test report of this ticket exists, so the comparison applies, and the hashes match.
- Delta range (`mutation-items.sh <scratch> 4f12ed8`): one item, `acceptance/aoe4-chart-views.spec.ts:257` assertion. Its row in implementer-8 (R1, failing :257) is its own line. The :248 test row cites the same break and the same line, which is inside that test.
- Test files across the whole branch: the delta changes only `aoe4-chart-views.spec.ts`. Every other test file is byte-identical to `4f12ed8`, which review 7 checked against the Bar in full. The delta weakens or deletes no test, and the one restored assertion can fail (item 4 above).

## Acceptance criteria

The delta re-check covers the criteria tagged (respec 1)/(respec 2) (items 2, 4, 5, 6 lead-in, 10, 12). The rest keep review 7's verdicts, because the delta does not touch the code or tests they rest on.

1. runKey / RUN_STROKE_DASH: pass (review 7, unchanged).
2. (respec 2) Rows: pass. `chart-rows.test.ts:32-75` and `:262-297` pass at the tip (component unit run: 38 files, 1120 tests passed). The prefix change only touches the offset lookup, and `:262-297` still covers it.
3. Colour from the union: pass (unchanged).
4. (respec 2) legendItems: pass (unchanged code; tests pass).
5. (respec 1, respec 2) Line-listing function: pass at the function level (unchanged; the `line-chart.tsx:157` wiring note from review 7 stands).
6. Offset view, `trueCount`, `wholeNumberAxis`: pass. `wholeNumberAxis` uses `seriesKeyOf` with the widened prefix. `chart-rows.test.ts:314-322` passes.
7. Run legend rule and static render: pass (unchanged).
8. Non-active age-up rule: pass (unchanged).
9. Upgrade dots and draw order: pass (unchanged).
10. (respec 2) Population cap marks: pass (code and tests unchanged). The doc sentence now matches (fix 1).
11. `Results` active run and typecheck: pass. `npx tsc --noEmit` is clean at the tip.
12. (respec 2) One run at position 1 draws today's output: pass. With review 7 finding 4 fixed, the acceptance edits keep every non-pinned assertion: the Gather rates view check is back.
13. A pin no longer reaches the charts: pass (unchanged).
14. Docs and page help: pass. Both doc sentences are fixed (fixes 1 and 2), and the rest of the doc and the page help match the code (review 7).
15. No INVARIANTS.md regressions: pass.

## Invariants touched

- A1 to A3: hold. The delta changes no simulation code and adds no game number.
- S1 to S3: not touched.

## Lint

`npx tsc --noEmit && npm run lint:dup` at the tip: clean. tsc reports no errors, and jscpd finds 0 clones in both the source and test configs.

## Bot reconciliation

`REPO.md` `reviewBot.cli` and `rulesFile` are empty, so no bot ran.

## UI inspection

Skipped: the delta changes no UI (it changes one acceptance spec, one regex in a row builder whose effect is covered by unit tests, and two doc sentences). Review 7 ran the inspection at `4f12ed8`.

## Non-blocking notes

- Review 7's note on `line-chart.tsx:157` still applies: the `drawnRuns.length` wiring of `runLines` has no test. The page draws one run today, so nothing on the page shows it.

## Coverage

- Reviewed: the full delta `4f12ed8..95b9efe` (3 files), the two users of `RUN_KEY_PREFIX`, the `readLayout` helper, `line-chart.tsx:239` animation setting, implementer-8's Required-fix list and Mutation checks, and `mutation-items.sh` output for the full range and the delta range.
- Ran: `commands.lint` and `vitest run components/apps/aoe4-build-order` (unit only). No acceptance or browser tests, per the role.
- No `REVIEW.md` at the repo root.

## Verdict

verdict: APPROVE
tip: 95b9efe269de2e5164bb0ac52eee1285e47d66c8
