# SGS-271 review 6

- Ticket: SGS-271 (Abbasid Eco Wing 2TC reference build), risk standard, Type Feature
- Branch `sgs-271-eco-wing-2tc`, tip `0698ca59e16bf26544cefc067f2d1b03a94939b6`, base `origin/main`, not stacked
- Mode: first review (full branch, `git diff origin/main...HEAD`, 7 files)

## Blocking findings

1. `data/aoe4-build-order/builds/abbasid-eco-wing-2tc.json:35` - contract - The build has a `build mill from berry then berry` step that is not in the ticket's guide step list. The ticket only lets the build hold "steps that follow the guide" and allows one kind of edit: "a step that does not match the guide's step list above may be corrected to match it". It says nothing about adding a step the list lacks, and the mill's position is the implementer's own choice (the README entry and implementer report 5 both say so). The step is needed: the snapshot `data/aoe4-build-order/aoe4world/abbasid.json` has Fresh Foodstuffs `producedBy: ["mill"]`. My probe matches the implementer's claim. Without the mill, step `fresh-foodstuffs` stays `waiting` with a `step-stuck` warning and the second Town Center is never reached (criterion 5 fails). Dropping both the mill and Fresh Foodstuffs also leaves the second Town Center `waiting` with `step-stuck` at 420 s. With or without the mill, Feudal is 241.07 s with 18 villagers, so the mill is not tuning toward the reference. Why it matters: a guide-reference build now holds a step the guide list lacks, placed at an invented point, and the ticket leaves that undecided. Direction: spec gap below (owner).
2. `acceptance/aoe4-abbasid-wing.spec.ts:39` - test - Criterion 8 says "The Playwright spec asserts what is rendered, not a class or attribute alone". To show the Economic Wing step "as an age-up", the spec checks only the row's `data-kind="age-up"` attribute. The page renders a visible `step-kind-badge` with text `Age up` in that row's run cell (`components/apps/aoe4-build-order/step-annotation.tsx:20-24`, label from `step-annotations.ts:16`). The current assertion still passes if `StepKindBadge` renders nothing or the wrong label for `age-up`, since `step-table.tsx:331` sets `data-kind` either way. Direction: assert on the rendered badge. After `showView(page, 'table')`, use `await expect(page.locator(\`[data-testid="step-row"][data-step="${wingStep}"] [data-testid="step-kind-badge"]\`)).toHaveText('Age up')`. You can keep the row attribute check as well. The production break it fails on: `step-annotation.tsx:20`, make `StepKindBadge` return `null` when `kind === 'age-up'` (row `data-kind` is still `age-up`). Before the break the badge text is `Age up`; after it, the badge is missing. Add the item row to the Mutation checks.
3. `acceptance/aoe4-abbasid-wing.spec.ts:52` - test - This is the same criterion-8 gap in the control case. "no age-up step" is checked only as a count of rows carrying the `data-kind="age-up"` attribute, not as rendered text. Direction: assert that no `Age up` badge is visible in the step table: `await expect(page.getByTestId('step-kind-badge').filter({ hasText: 'Age up' })).toHaveCount(0)`. The production break it fails on: `step-annotations.ts:140`, return `'age-up'` for every `build` step (the existing claim-row break). The Dark Age House of Wisdom row then renders an `Age up` badge, so the count goes from 0 to 1. Update the claim row for `aoe4-abbasid-wing.spec.ts:42` "no age-up step" to cite the new line.

## Acceptance criteria

1. List order (four English builds, then Dark Age, then Eco Wing 2TC): pass. `builds.test.ts:205` asserts the exact list. The swap, move and drop breaks are recorded, and the "last" assertion is gone.
2. Civ, source, start rally, integers, paste round trip, Abbasid valid, English `unknown-id`: pass. `builds.test.ts:302-316`, plus the per-build `describe.each` round trip, which picks up the new file (77 tests ran in my run).
3. Feudal within 15 s of 236 s, villagers within 1 of 17: pass. `builds.test.ts:318-325`. My probe measured Feudal at 241.07 s with 18 villagers (the samples at 240 and 245 s both read 18). The delay break (130 to 160) and the count break (berry 5 to 6) are recorded.
4. The wing step's `completedAt` equals the age-2 `reachedAt`, and an `age-up` marker sits at that time: pass. `builds.test.ts:335-343`.
5. Past the second Town Center, every non-reaction step has started, nothing is `waiting`, and there is no `step-stuck` warning: pass on the current data. `builds.test.ts:327-333` through `expectAllStartedNoneStuck`. It depends on the mill step in finding 1.
6. No `PRODUCTION_FLOORS` row, and the table is still the four English builds: pass. `builds.test.ts:345-348`.
7. Simulate API: the Eco Wing answers 200, the result is valid, and `ages` reaches Feudal; the Dark Age 150 s cases keep their assertions: pass, judged by reading `aoe4-abbasid-shipped-build.spec.ts:21-28` and the implementer's single-file run (5 passed). I did not run it.
8. Real page (Feudal marker, Economic Wing step shown as age-up, Dark Age control) asserting what is rendered: fail. The step-kind checks are attribute-only (findings 2 and 3). The marker checks count rendered `chart-marker` elements; `line-chart.tsx:267` renders only `visible` markers, so those count as rendered.
9. Page specs that loop over or pick shipped builds, each run alone: pass, by the implementer's record (nine files listed with counts, none edited).
10. (respec 1) Unit files that loop over shipped builds, each run alone, none edited: pass, by the implementer's record (eight files listed with results).
11. Docs describe the new build, state no measured numbers, and leave no stale sentence: pass. I read both doc diffs against the code, and a grep for "five prebuilt", "one Abbasid" and "the Abbasid build" finds nothing.
12. English and Dark Age results unchanged; existing tests keep their assertions apart from the inversions: pass. The diff changes no rule or data file other than the new build. The Dark Age waiting/stuck assertions moved verbatim into `expectAllStartedNoneStuck`, a structural change with no assertion edited.
13. No INVARIANTS regressions: pass (see below).

## Invariants touched

- A1 (game numbers only from data): holds. The build holds only guide times, counts and builder counts, and no simulation code changed.
- A2 (resources never go negative): holds. No engine change. Affordability waits still show in timings (the wing trigger is 130 s and it starts at 141.07 s).
- A3 (deterministic): holds. No randomness or clock.

## spec-checklist

- Contracts (`lib/**`): no Key-surface name changed, and the new build name matches the ticket. Holds.
- Scope: no `golang/` change and nothing out of scope. "No open question answered with an invented constant": the mill position is the open point, raised as finding 1 and the spec gap.
- Naming: `ECO_WING_NAME`, `expectAllStartedNoneStuck` and `villagersAt` state their intent. Holds.
- A1-A3: as above.

## Mutation record

`mutation-items.sh check` over `origin/main` with `SGS-271-implementer-5.md` printed nothing: every item has a row and the hash is current. Reading the claim rows, each failing line checks its claim. The exceptions are the two step-kind lines in findings 2 and 3, whose breaks are real but only reach an attribute.

## Lint

`npx tsc --noEmit && npm run lint:dup` in the review scratch found zero issues and 0 clones in both jscpd configs.

## Bot reconciliation

There is no `reviewBot.cli` or `rulesFile`, so this section does not apply.

## Non-blocking notes

- `data/aoe4-build-order/README.md:228-230`: the step list says "the `economic-wing` research at 2:10" and "five sheep villagers moved to wood at 2:12". These are the trigger values; the steps actually start at 2:21 because the wing waits for resources. The next sentence ("The guide's times ... are the build's trigger ... values") covers this reading, so I am not filing it.
- `builds.test.ts:296` `villagersAt` reads the last sample at or before `reachedAt`, which is 240 s for a 241.07 s Feudal. It does not use `countAt`, which needs an exact sample time. My probe shows no villager arrives between 240 and 245 s, so the result is right today.
- Removing the `numbers.length > 0` guard leaves the integer loop vacuous if `numbersIn` ever returned `[]`. No production change can cause that (the build has trigger seconds), so it is not a finding.

## Coverage

- Reviewed: all 7 changed files (`builds.ts`, `builds.test.ts`, the new build JSON, both acceptance specs, `docs/aoe4-build-order-ui.md`, `data/aoe4-build-order/README.md`), plus `test-helpers.ts`, `step-table.tsx`, `step-annotation.tsx`, `step-annotations.ts`, `line-chart.tsx`, `rules/abbasid.json` (`techRequires`) and the Fresh Foodstuffs snapshot entry. Siblings compared: `acceptance/aoe4-civ.spec.ts` (gatedTest, `WARM_UP_TIMEOUT_MS`, `openPage`/`waitForRun` imports) and `acceptance/aoe4-step-annotations.spec.ts:561` (reads `step-kind-badge`).
- Ran: `builds.test.ts` (77 passed) and a throwaway probe in the review scratch, deleted afterwards (the shipped build, the build without the mill, and the build without the mill and Fresh Foodstuffs).
- UI inspection not run: the diff changes no component, style or markup (data, tests and docs only).
- REPO checklist "Every diff" (`npx next build`, load touched pages): no page or component is touched. I did not re-run the build; the implementer reports a passing `next build` at a tip whose later commits change only test files. The "AoE4 build order" section: no helper or constant is copied from another module, the engine doc is unaffected, and the UI rules do not apply. The "Combat simulator", "Starcraft helper", "Shared code" and `golang/` sections do not apply.
- Not reviewed: the guide page itself (no network tool), so I could not check whether the guide builds a mill or when.

## Spec gaps

- The owner must decide whether the Eco Wing 2TC build may carry a `build mill` step that the supplied guide step list lacks. It is needed because the Abbasid data researches Fresh Foodstuffs at a mill; without it, Fresh Foodstuffs and the second Town Center are stuck, and dropping Fresh Foodstuffs too still leaves the second Town Center waiting. If the step is allowed, the owner must also say when the guide builds it. Today it sits right after the house, built by a berry villager, a position the implementer chose. [owner]

## Verdict

verdict: NEEDS_SPEC
tip: 0698ca59e16bf26544cefc067f2d1b03a94939b6
