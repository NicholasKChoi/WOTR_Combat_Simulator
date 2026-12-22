# SGS-270 ticket report (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-270-golden-age-orchard.md`

## Summary

SGS-270 "Abbasid CivRules: Golden Age tiers, the Administration Wing boost, the orchard, and `constructionModifier`". Component aoe4-build-order, M19, risk high. About 220 LOC (was 210). Depends on SGS-266. I re-specced it from the three `[mechanical]` gaps in `reports/SGS-270-spec-gate-2.md`, plus the cheap non-blocking notes:

- **Criterion 1 (respec 1)**: it is now a test. Each shipped English build is simulated on English data with `ABBASID_RULES` and with `NO_CIV_RULES`, and the results must be deep-equal. The existing English tests pass without assertion edits. `simulateBuildOrder` already takes a `rules` argument at the base, so the test can be written.
- **Schema criterion (respec 1)**: it now rejects a non-positive `gatherRate`, `constructionRate` or `boost`.
- **Overlay fields, Scope**: the load-error style to follow is now the `entryAgeOverrides` load errors in `data.ts` (`entryAgeOverrides: unknown entry "<id>"`). I checked that text at `origin/main`. `techRequires` is no longer named anywhere in the ticket.
- **Notes folded in**:
  - `buildGameData` rejects a `countClass` that no snapshot entry's classes include. This is in Scope and the schema criterion.
  - `startConstruction` throws when a `constructionModifier` result is not a positive finite number, like `productionSeconds` does. This is in Scope, and added to the `constructionModifier` criterion (respec 1).
  - A run with no berry stock entry gets no orchard and no error. This is in Scope, and added to the orchard criterion (respec 1).
  - Context now says the count class covers military as well as economic buildings.
- I appended a `## Re-spec 1 - 2026-12-21` section.

Diagrams: the existing control-loop phase flowchart, unchanged.

Open questions: none.

## Overlap and notes

- **Lint warnings left standing**:
  - The `sibling-overlap` warnings against SGS-268 and SGS-269 stay. Spec-gate judged the shared files a hunk-level overlap, and parallel work fine with mechanical rebase conflicts.
  - The `review-only` warning on the docs criterion stays. It is about doc text, which no test can run.
- **Designer note, not blocking**: the M19 design Contracts give `orchardFood` as `number`, and `goldenAge` without `source`/`unverified`. The ticket makes them hand values (`HandValue<number>`, and `source`/`unverified` on the object). The design table should be updated so later tickets that read `orchardFood` know this.
- **Process note**: I appended the Re-spec section with a `printf >>` instead of the Edit tool. The content is correct.

ticket-lint: no errors.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-270-golden-age-orchard.md
risk: high
questions: 0
