# SGS-280 review report

- Ticket: SGS-280, "Add the guide file format, the guide comparison and circularity check, and the ENG 1TC guide" (Feature, risk high)
- Branch: `sgs-280-guide-format-and-comparison`, tip `f2cbd33debf72fdc26e5039840905e81ecdb942e`, base `origin/main`
- Review after Rework 1. No tip had been approved before, so I read the whole branch again, not only the delta.

The required fix landed as directed and nothing else changed. No blocking findings.

## Blocking findings

None.

## Rework 1 check

- `git diff df7dabb..f2cbd33` touches only `lib/aoe4-build-order/guides/guide-schema.ts`: the import and line 5, now `SIM_INPUT_BOUNDS.durationSeconds.max`.
- That bound is 3600 (`schema.ts:38`), so behavior is unchanged. The 3600 and 3601 rows (`guide-schema.test.ts:38`, `:58`) are as they were.

## Acceptance criteria

| # | verdict | evidence |
|---|---|---|
| 1 schema accepts and rejects | pass | `guide-schema.test.ts:32-40` accepts, including equal `at`; `:44-65` rejects one broken rule per row and expects exactly one issue; `:72-78` covers an unknown key on all seven kinds |
| 2 directory, raw file, no problems | pass | `guides.test.ts:11-13`, `:46-57`; the build is read from the raw JSON and compared with the returned order |
| 3 `english-1tc` listed, Feudal reached | pass | `guides.test.ts:22-37` |
| 4 each checkpoint kind | pass | `KIND_ROWS`, `compare.test.ts:84-103`; each row throws if its run cannot tell the right reading from the wrong one |
| 5 rounding and limits | pass | `compare.test.ts:123-135`, including a checkpoint at the Feudal time and one second after |
| 6 statuses and reported tolerance | pass | `compare.test.ts:136-154` |
| 7 `problems` lines | pass | `compare.test.ts:160-178` |
| 8 circularity rules | pass | `compare.test.ts:193-223`, including a start at exactly the trigger's seconds and a cause that never starts |
| 9 every matching step is a cause | pass | `compare.test.ts:197`, `:200`, `:202` |
| 10 age cause and repeated steps | pass | `compare.test.ts:195`, `:204-206`, `:226-231` |
| 11 `autoHouses`, run length, error | pass | `compare.test.ts:236-255` |
| 12 docs | pass | The added text in the library README, `ARCHITECTURE.md` and the data README, read against the code |
| 13 no invariant regressions | pass | see below |

## Invariants

- A1 holds: the new code has no game cost, time or rate. The tolerances and the 300 s margin are comparison settings from the design.
- A2 holds: the engine and its payment checks are unchanged.
- A3 holds: the new modules read no clock and no randomness.

## Guide transcription

I fetched the live guide from its API and compared it with `english-1tc.json`.

- The guide's split plus its builders gives 13 at 2:20, 17 at 3:50, 19 at 4:00 and 5:00, 21 at 5:15, 26 at 6:00 and 27 at 7:00. The villager checkpoints and the triggers on those lines match. Its Feudal time is 240 s, as in the file.
- Every building, tech and unit the guide names is in the build. No step has a `time` trigger.
- The rally at 12 villagers and the builder choices at 5:15 and 6:00 are interpretations, and `choices` states them.

## Tests and mutation record

- The diff edits no pre-existing test, and the rework edits no test.
- `mutation-items.py check` over `origin/main` with implementer reports 7 and 9 printed nothing and exited 0, so every item has a row and the hash is current.
- The `KIND_ROWS` rows, which the script does not list, are recorded in report 7. I read the claim rows: each failing line is an assertion of its claim.
- The rework changed `guide-schema.ts:5`. Report 9 re-ran both rows that exercise it, and both failed on their own assertion.

## Bot reconciliation

`REPO.md` sets no review bot CLI or rules file. Nothing to reconcile.

## Non-blocking notes

Carried over from `SGS-280-review-8.md`; none needs action in this ticket.

- `compare.test.ts:217`: the mill and the `survival-techniques` research cause none of that row's checkpoints, so they add nothing to it.
- `guide-schema.ts:9`: the kebab-case pattern is equivalent to the unexported `ID` in `parse-text.ts`, which is the paste format's id token.
- `compare.ts:163-165`: a `unit` checkpoint on a unit that only a landmark or wing grants gets a "no step of the build makes" line. That follows the ticket's wording, and no listed guide has one.
- `readAt` also rejects impossible dates, slightly stricter than the ticket.

## Coverage

- Reviewed: all 10 changed files, plus `repeat.ts`, `builds.ts` and the parts of `schema.ts` the new code relies on.
- Lint (`npx tsc --noEmit && npm run lint:dup`): clean, 0 clones.
- Unit tests (`npm test`): 5114 passed, 2 skipped. The skip count matches the live Blob skip that `REPO.md` accepts.
- Build (`npx next build`): passed.
- I did not repeat the extra `compareGuide` probes of the first review, since `compare.ts` has not changed.
- UI inspection: not run, because the diff changes no UI. I loaded no page for the same reason.
- `REPO.md` checklist: "Every diff" and "AoE4 build order" applied; no copied helper, constant or tolerance remains that I would block on. There is no `REVIEW.md`. The one `LESSONS.md` entry covers `acceptance/**`, which is untouched.
- The `LSP` tool was not available.

## Verdict
verdict: APPROVE
tip: f2cbd33debf72fdc26e5039840905e81ecdb942e
