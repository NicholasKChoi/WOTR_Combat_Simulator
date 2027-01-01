# SGS-280 review report

- Ticket: SGS-280, "Add the guide file format, the guide comparison and circularity check, and the ENG 1TC guide" (Feature, risk high)
- Branch: `sgs-280-guide-format-and-comparison`, tip `df7dabb944badccdea2cbb7e9f49133df1d44139`, base `origin/main`
- First review, whole branch.

The comparison, the circularity check, the guide transcription, the tests and the docs all match the contract. One blocking finding: a limit copied from a module the file already imports from.

## Blocking findings

1. `lib/aoe4-build-order/guides/guide-schema.ts:5` - checklist(AoE4 build order: copied constant) - `MAX_AT_SECONDS = 3600` writes the longest run as a literal. `lib/aoe4-build-order/schema.ts:38` already exports it as `SIM_INPUT_BOUNDS.durationSeconds.max`. This file already imports from `../schema` (line 3), and `compare.ts:184` reads that bound to cap the run.
   - Why it matters: a checkpoint's `at` may not pass the end of the run, so the two limits are one fact. If the run limit were lowered, the schema would still accept a later `at`. `compare.ts:89` (`findLastIndex`) would then silently report the last sample of the shorter run as the `villagers`, `gatherers` or `banked` value at `at`. `REPO.md`'s AoE4 checklist makes a copied constant blocking.
   - Direction: `const MAX_AT_SECONDS = SIM_INPUT_BOUNDS.durationSeconds.max;`, adding `SIM_INPUT_BOUNDS` to the import from `../schema`. I tried this in the scratch: `tsc` is clean and the 119 guide tests pass. No test change is needed, since the 3600 and 3601 rows still check the value.

## Acceptance criteria

| # | verdict | evidence |
|---|---|---|
| 1 schema accepts and rejects | pass | `guide-schema.test.ts:32-40` accepts, including equal `at`; `:43-68` has one row per Scope rule, each expecting exactly one issue at the right path; `:71-82` checks the unknown key on all seven kinds |
| 2 directory, raw file, no problems | pass | `guides.test.ts:11-13`, `:46-57`; the build is checked from the raw JSON and compared with the returned order |
| 3 `english-1tc` listed, Feudal reached | pass | `guides.test.ts:22-37`; my run gives Feudal at 262.57 s, reported as 263 |
| 4 each checkpoint kind | pass | `KIND_ROWS`, `compare.test.ts:84-103`. Each row throws unless the right and wrong readings differ in its run. All breaks the criterion names have a row; leaving out the starting villagers fails `:97-98`, which expect `6 +` the produced count |
| 5 rounding and limits | pass | `compare.test.ts:122-135`: 15/16 s, 30/31 s, 1/2 villagers, 2/3 gatherers, at the Feudal time and one second after |
| 6 statuses and reported tolerance | pass | `compare.test.ts:136-155` |
| 7 `problems` lines | pass | `compare.test.ts:159-178` |
| 8 circularity rules | pass | `compare.test.ts:192-224`, including a start at exactly the trigger's seconds and a cause that never starts |
| 9 every matching step is a cause | pass | `compare.test.ts:197`, `:200`, `:202` |
| 10 age cause and repeated steps | pass | `compare.test.ts:195`, `:204-206`, `:226-231`. In `:204-206` the entry at the cause's `build.steps` position is a copy that never starts, so a lookup by position gives no line |
| 11 `autoHouses`, run length, error | pass | `compare.test.ts:236-255` |
| 12 docs | pass | Library README, `ARCHITECTURE.md` and data README, each sentence read against the code |
| 13 no invariant regressions | pass | see below |

## Invariants

- A1 holds: no game cost, time or rate is in the new code. The tolerances and the 300 s margin are comparison settings from the design.
- A2 holds: the engine and its payment checks are unchanged.
- A3 holds: no clock or randomness is read, and the comparison is a pure function of the guide and the data.

## Guide transcription

I read the live guide from its API and compared it line by line with `english-1tc.json`.

- Every villager trigger equals the guide's split plus its builders on that line: 7, 8, 8, 9, 13, 17, 19, 19, 21, 26, 27. The exception is the rally at 12, which `choices` explains.
- All the guide's buildings, techs and units are present, in the guide's order. No step has a `time` trigger.
- Measured: every checkpoint is within its default except Feudal (+23 s, limit 15 s), which the ticket allows. No exception is set.

## Tests and mutation record

- No pre-existing test is edited.
- `mutation-items.py check` over `origin/main` with `SGS-280-implementer-7.md` printed nothing and exited 0, so the hash is current.
- I read the claim rows: each failing line is an assertion of its own claim. For table tests, the claims are the row names, and each row has its own break failing on the table's assertion. The `KIND_ROWS` rows, which the script does not list, are recorded separately.
- The breaks are mostly working versions of the rejected alternative.

## Bot reconciliation

`REPO.md` sets no review bot CLI or rules file. Nothing to reconcile.

## Non-blocking notes

- `compare.test.ts:217` - in "causes with no trigger", the mill and the `survival-techniques` research cause none of that row's checkpoints, so they check nothing. The untriggered tech and unit cases are still covered by the exact-match rows `:205` and `:206`.
- `guide-schema.ts:9` - the kebab-case pattern is equivalent to the unexported `ID` in `parse-text.ts:16`. I did not block on it, because that one is the paste format's id token and this one is a file and checkpoint name.
- `compare.ts:163-165` - units an Abbasid Military Wing grants on completion count in `unitsProduced`, but no `produce` step makes them. A `unit` checkpoint on such a unit gets a "no step of the build makes" line. That follows the ticket's wording, and no listed guide has such a checkpoint.
- `readAt` also rejects impossible dates, slightly stricter than the ticket. Harmless.

## Coverage

- Reviewed: all 10 changed files, plus `repeat.ts`, `civ-catalog.ts`, `builds.ts`, and the parts of `schema.ts`, `model.ts` and `simulate.ts` the new code relies on.
- Lint (`npx tsc --noEmit && npm run lint:dup`): clean, 0 clones.
- Unit tests (`npm test`): 5114 passed, 2 skipped (the accepted live Blob skip).
- Build (`npx next build`): passed.
- Extra probes of `compareGuide`, since removed: `at` of 0 and 3600, a fractional completion, an id of `__proto__`, a landmark with a clock that is never reached, and a reaction step. All behaved as specified.
- UI inspection: not run, because the diff changes no UI and no page imports the new modules. For the same reason I loaded no page.
- `REPO.md` checklist: "Every diff" and "AoE4 build order" applied, giving finding 1. No `REVIEW.md` exists. The one `LESSONS.md` entry covers `acceptance/**`, which is untouched.
- The `LSP` tool was not available; the new exports have no callers outside `guides/`.

## Required fixes

- [ ] lib/aoe4-build-order/guides/guide-schema.ts:5 - Replace the literal with `const MAX_AT_SECONDS = SIM_INPUT_BOUNDS.durationSeconds.max;` and import `SIM_INPUT_BOUNDS` from `../schema` beside `buildOrderShape`. Keep the 3600 and 3601 test rows as they are.

## Verdict
verdict: REQUEST_CHANGES
tip: df7dabb944badccdea2cbb7e9f49133df1d44139
text-only: no
