# SGS-276 implementer report 5

- Ticket: SGS-276 (Show the best score per hole value in the Search panel), risk standard
- Branch: `sgs-276-hole-best-scores`, base `origin/main` (d758cfe)
- Tip: `b2beaff70810720e0f101812d324fe401fa00f3e` (one commit)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-276-hole-best-scores`
- First pass (no earlier implementer report); the checkout was created by `checkout.sh task`, so no own-commit check applied.

## Files touched

- `lib/aoe4-build-order/search/hole-scores.ts` (new): `HoleScores`, `holeScores(template, candidates)`.
- `lib/aoe4-build-order/search/hole-scores.test.ts` (new): unit tests.
- `lib/aoe4-build-order/search/worker-protocol.ts`: `SearchProgress.holeScores`.
- `components/apps/aoe4-build-order/search-worker-handler.ts`: `snapshot()` posts `holeScores(template, candidates)`. I recompute per post, as `rejectionTally(candidates)` does already, instead of keeping running maxima, so no drift is possible.
- `components/apps/aoe4-build-order/search-worker-handler.test.ts`: new `holeScores` test.
- `components/apps/aoe4-build-order/search-panel.tsx`: `HoleValueScores`, and `HoleRows` reads `keptRun(run)?.progress.holeScores`, matched by name.
- `components/apps/aoe4-build-order/search-panel.module.css`: `.holeScores`, `.holeScore` (weight 400), `.topScore` (weight 700).
- `components/apps/aoe4-build-order/search-panel.test.ts`: new `SearchPanelView hole scores` describe, and `holeScores: []` in the `EMPTY` literal.
- `components/apps/aoe4-build-order/search-run.ts`: `EMPTY_PROGRESS` gains `holeScores: []`.
- `components/apps/aoe4-build-order/search-run.test.ts`, `search-table-model.test.ts`: `holeScores: []` added to progress literals.
- `acceptance/aoe4-page-search.spec.ts`: new Playwright test.
- `docs/aoe4-build-order-ui.md`, `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md`: docs.

## Tests run

- Full unit suite `npm test`: 142 files passed, 1 skipped; 4678 passed, 2 skipped. The 2 skips are the live blob tests that REPO.md accepts.
- New unit tests, 4 files:
  - `hole-scores.test.ts`: 4 tests. Rejected candidates are ignored. A never-evaluated value is null. Hole and value order are kept whatever the arrival order. The highest score is kept, and ties are each reported.
  - `search-worker-handler.test.ts`: 1 test. `holeScores` is posted on every progress and on done, and the done value equals `holeScores(template, run candidates)` for a two-hole template (A, T) that has both null and numeric bests.
  - `search-panel.test.ts`: 8 cases in the new describe. Rendering, rounding, dash, tied emphasis, all-null hole, name matching, and the states that read exactly as the result table does.
- Acceptance spec `acceptance/aoe4-page-search.spec.ts`, added test at line 269.
  - Command (one `run.sh` call): `link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-page-search.spec.ts -g 'best score per scored value'`
  - Result: 1 passed, at the final tip as well.
  - It uses the real worker with a two-hole run (V 6..25, W 1..5, budget 20).
  - It checks a score per scored value, `—` for unscored values, emphasised weight > non-top weight (computed `font-weight`), and that a new Run clears the scores and then refills them.
- Pre-existing tests edited: only the added `holeScores: []` field in progress literals. Rule: ticket Scope, tests bullet.
  - `search-panel.test.ts:EMPTY`
  - `search-run.test.ts:progressOf`
  - `search-run.test.ts` `progress: { evaluated: 0, ... }` literal in the failed-run test
  - `search-table-model.test.ts:progress`

## Doc claims

- `docs/aoe4-build-order-ui.md` Search paragraph: "Each hole row also lists, under its inputs ... `<value>: <best score>` ...".
  - Backed by `search-panel.tsx:HoleValueScores` (text is `${value}: ${shown(best)}`).
  - "rounded to 2 decimals like the table's scores" is the `shown` helper.
  - "`<value>: —`" is the null branch.
  - "shown in bold, and so is every tied value; when every value reads `—` none is" is `emphasised = best !== null && best === top` with `.topScore { font-weight: 700 }`.
  - "clear and refill exactly when the table does (a new Run clears them, a failed run keeps them with the table)" is `HoleRows` and `ResultTable` both reading `keptRun`.
  - "a row with no name, or whose name matches no hole of the run ... shows none" is `holeScores.find(name === hole.name)`, returning null when absent.
- `lib/aoe4-build-order/README.md`: "`search/hole-scores.ts`: `holeScores`, the best accepted score per hole value over a search's candidates." Backed by `hole-scores.ts:holeScores`.
- `ARCHITECTURE.md` "AoE4 build search" row: "`hole-scores.ts` the best accepted score per hole value". Same code.
- `docs/aoe4-build-order-search.md`: unchanged. It lists no worker progress fields.

## Pinned outputs

None. The tests compare against the unit's own inputs (`holeScores(template, candidates)` rebuilt from the same run).

## Mutation checks

`mutation-items.sh` run: `at b2beaff70810720e0f101812d324fe401fa00f3e eaff2d5b20fb72da`.

The breaks ran in the `mutate-SGS-276` scratch of the task branch, never in the task checkout. Two scratch copies were used: one at c5b2864 and a first at b3dc8f4. The only later differences are two deleted assertions (`holeScores` on the last progress in the handler test, and the post-refill `toHaveLength(2)` in the spec), so no break's target line moved. The scratch was provisioned with `link-node-modules.sh .` and `npm run acceptance:setup` (run.sh, in the scratch). Each file was reset with `git checkout -- <file>` plus `git diff --exit-code` after every break.

`tree-record.py` of the task checkout before and after: status listing empty and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (everything was committed, so the tracked diff is empty); the two match.

The breaks are in `lib/aoe4-build-order/search/hole-scores.ts` (hs), `components/apps/aoe4-build-order/search-panel.tsx` (panel), `search-worker-handler.ts` (handler) and `search-run.ts` (run).

| item | break | failing line |
|---|---|---|
| lib/aoe4-build-order/search/hole-scores.test.ts:23 | hole-scores.ts: `continue` condition without the rejection check | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:23 "ignores a rejected candidate (a value with only rejected candidates is null)" | hole-scores.ts: `continue` condition without the rejection check | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:23 "one with an accepted candidate has its score" | hole-scores.ts: `?? null` to `?? 0` | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| lib/aoe4-build-order/search/hole-scores.test.ts:25 | hole-scores.ts: `continue` condition without the rejection check | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| lib/aoe4-build-order/search/hole-scores.test.ts:26 | hole-scores.ts: `point[name]` to `point.A` (every hole keyed by A) | lib/aoe4-build-order/search/hole-scores.test.ts:26 |
| lib/aoe4-build-order/search/hole-scores.test.ts:29 | hole-scores.ts: `values.map` to `[...values].sort().map` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "reports a never-evaluated value as null" | hole-scores.ts: `?? null` to `?? 0` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "keeps the template hole order" | hole-scores.ts: `template.holes.map` to `[...template.holes].reverse().map` | lib/aoe4-build-order/search/hole-scores.test.ts:33 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "keeps each hole's value order" | hole-scores.ts: `values.map` to `[...values].sort().map` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "whatever order the candidates arrive in" | hole-scores.ts: loop only over `[...candidates].reverse().slice(0, 1)` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| lib/aoe4-build-order/search/hole-scores.test.ts:33 | hole-scores.ts: hole order reversed | lib/aoe4-build-order/search/hole-scores.test.ts:33 |
| lib/aoe4-build-order/search/hole-scores.test.ts:34 | hole-scores.ts: `?? null` to `?? 0` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| lib/aoe4-build-order/search/hole-scores.test.ts:35 | hole-scores.ts: `point[name]` to `point.A` | lib/aoe4-build-order/search/hole-scores.test.ts:35 |
| lib/aoe4-build-order/search/hole-scores.test.ts:39 | hole-scores.ts: `if (held === undefined || score > held)` to `if (true)` (the latest score replaces; the rejected alternative) | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:39 "takes the highest score per value, not the latest" | hole-scores.ts: `score > held` to `score < held` (lowest kept) | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:39 "equal top scores in two values each with its own number" | hole-scores.ts: record a value only when it beats the maximum over all values | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| lib/aoe4-build-order/search/hole-scores.test.ts:41 | hole-scores.ts: `if (true)` (latest wins) | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| lib/aoe4-build-order/search/hole-scores.test.ts:42 | hole-scores.ts: `point[name]` to `point.A` | lib/aoe4-build-order/search/hole-scores.test.ts:42 |
| lib/aoe4-build-order/search/hole-scores.test.ts:45 | hole-scores.ts: `values:` to `candidates.length === 0 ? [] : values.map(...)` | lib/aoe4-build-order/search/hole-scores.test.ts:46 |
| lib/aoe4-build-order/search/hole-scores.test.ts:46 | hole-scores.ts: `values:` to `candidates.length === 0 ? [] : values.map(...)` | lib/aoe4-build-order/search/hole-scores.test.ts:46 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:217 | search-worker-handler.ts snapshot: `holeScores: []` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "posts holeScores on every progress" | search-worker-handler.ts snapshot: `candidates.length < 6 ? [] : holeScores(...)` | components/apps/aoe4-build-order/search-worker-handler.test.ts:231 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "and on done" | search-worker-handler.ts snapshot: `holeScores: []` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "at done equals holeScores over the run candidates (a drifting tally fails)" | search-worker-handler.ts snapshot: `holeScores(template, candidates.slice(1))` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "for a template with two holes" | hole-scores.ts: `template.holes.map` to `[...template.holes].reverse().map` | components/apps/aoe4-build-order/search-worker-handler.test.ts:222 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:222 | hole-scores.ts: hole order reversed | components/apps/aoe4-build-order/search-worker-handler.test.ts:222 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:223 | hole-scores.ts: `?? null` to `?? 0` (no null left) | components/apps/aoe4-build-order/search-worker-handler.test.ts:223 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:224 | hole-scores.ts: `best.get(value) ?? null` to `null` | components/apps/aoe4-build-order/search-worker-handler.test.ts:224 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:228 | search-worker-handler.ts snapshot: `holeScores(template, candidates.slice(1))` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:230 | search-worker-handler.ts snapshot: `if (at - lastPostAt < SEARCH_PROGRESS_INTERVAL) return;` to `return;` | components/apps/aoe4-build-order/search-worker-handler.test.ts:230 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:231 | search-worker-handler.ts snapshot: `candidates.length < 6 ? [] : holeScores(...)` | components/apps/aoe4-build-order/search-worker-handler.test.ts:231 |
| components/apps/aoe4-build-order/search-panel.test.ts:223 | search-panel.tsx HoleValueScores: `shown(best)` to `String(best)` | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 "its best score rounded as the table shows it" | search-panel.tsx HoleValueScores: `shown(best)` to `String(best)` | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 "a null best as a dash" | search-panel.tsx HoleValueScores: null branch `'—'` to `'0'` | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 "emphasises every tied top value" | search-panel.tsx HoleValueScores: emphasise only the first value equal to the top | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| components/apps/aoe4-build-order/search-panel.test.ts:225 | search-panel.tsx HoleValueScores: any of the three breaks above | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| components/apps/aoe4-build-order/search-panel.test.ts:233 | search-panel.tsx HoleValueScores: `emphasised` true for an all-null hole | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:233 "a dash for each value of a hole whose bests are all null" | search-panel.tsx HoleValueScores: null branch `'—'` to `'0'` | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:233 "emphasises none" | search-panel.tsx HoleValueScores: `emphasised` true for an all-null hole | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| components/apps/aoe4-build-order/search-panel.test.ts:235 | search-panel.tsx HoleValueScores: either break above | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| components/apps/aoe4-build-order/search-panel.test.ts:241 | search-panel.tsx HoleValueScores: `holeScores.find(...)` to `holeScores[i]` (by index; the rejected alternative) | components/apps/aoe4-build-order/search-panel.test.ts:244 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:241 "matches each row to its entry by name" | search-panel.tsx HoleValueScores: `holeScores[i]` | components/apps/aoe4-build-order/search-panel.test.ts:244 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:241 "shows nothing for a renamed row" | search-panel.tsx HoleValueScores: `find(...) ?? holeScores[0]` | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:241 "shows nothing for a row with an empty name" | search-panel.tsx HoleValueScores: `find(...) ?? holeScores[0]` | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| components/apps/aoe4-build-order/search-panel.test.ts:243 | search-panel.tsx HoleValueScores: `find(...) ?? holeScores[0]` | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| components/apps/aoe4-build-order/search-panel.test.ts:244 | search-panel.tsx HoleValueScores: `holeScores[i]` | components/apps/aoe4-build-order/search-panel.test.ts:244 |
| components/apps/aoe4-build-order/search-panel.test.ts:252 | search-panel.tsx HoleValueScores: HoleRows keeps the last non-empty scores in a global | components/apps/aoe4-build-order/search-panel.test.ts:252 |
| components/apps/aoe4-build-order/search-panel.test.ts:261 | search-panel.tsx HoleValueScores: ResultTable returns null for a failed run | components/apps/aoe4-build-order/search-panel.test.ts:261 |
| components/apps/aoe4-build-order/search-panel.test.ts:262 | search-panel.tsx HoleValueScores: HoleRows reads scores only when `run.status === 'done'` | components/apps/aoe4-build-order/search-panel.test.ts:262 |
| acceptance/aoe4-page-search.spec.ts:269 | see the rows below | acceptance/aoe4-page-search.spec.ts:284 |
| claim acceptance/aoe4-page-search.spec.ts:269 "a score for each evaluated value in each hole row" | search-panel.tsx: list only hole 0 | acceptance/aoe4-page-search.spec.ts:284 |
| claim acceptance/aoe4-page-search.spec.ts:269 "`—` for a value the run did not score" | search-panel.tsx: null branch `'0'` | acceptance/aoe4-page-search.spec.ts:296 |
| claim acceptance/aoe4-page-search.spec.ts:269 "the emphasised value has a larger computed font-weight" | search-panel.tsx: drop `styles.topScore` (data attribute stays) | acceptance/aoe4-page-search.spec.ts:294 |
| claim acceptance/aoe4-page-search.spec.ts:269 "starting a new Run clears the scores" | search-run.ts start: keep the previous `holeScores` in the running progress | acceptance/aoe4-page-search.spec.ts:299 |
| claim acceptance/aoe4-page-search.spec.ts:269 "and then refills them" | search-run.ts handle: blank `holeScores` on the second run | acceptance/aoe4-page-search.spec.ts:300 |
| acceptance/aoe4-page-search.spec.ts:284 | search-panel.tsx: list only hole 0 | acceptance/aoe4-page-search.spec.ts:284 |
| acceptance/aoe4-page-search.spec.ts:286 | search-panel.tsx: filter out null-best values | acceptance/aoe4-page-search.spec.ts:286 |
| acceptance/aoe4-page-search.spec.ts:288 | search-panel.tsx: text always `—` | acceptance/aoe4-page-search.spec.ts:288 |
| acceptance/aoe4-page-search.spec.ts:289 | search-panel.tsx: text `score <n>` (not numeric) | acceptance/aoe4-page-search.spec.ts:289 |
| acceptance/aoe4-page-search.spec.ts:291 | search-panel.tsx: `emphasised = false` | acceptance/aoe4-page-search.spec.ts:291 |
| acceptance/aoe4-page-search.spec.ts:293 | search-panel.tsx: `emphasised = true` | acceptance/aoe4-page-search.spec.ts:293 |
| acceptance/aoe4-page-search.spec.ts:294 | search-panel.tsx: drop `styles.topScore` | acceptance/aoe4-page-search.spec.ts:294 |
| acceptance/aoe4-page-search.spec.ts:296 | search-panel.tsx: null branch `'0'` | acceptance/aoe4-page-search.spec.ts:296 |
| acceptance/aoe4-page-search.spec.ts:299 | search-run.ts start: keep the previous `holeScores` | acceptance/aoe4-page-search.spec.ts:299 |
| acceptance/aoe4-page-search.spec.ts:300 | search-run.ts handle: blank `holeScores` on the second run | acceptance/aoe4-page-search.spec.ts:300 |

The rejected alternatives were the panel's by-index matching and the handler's latest-wins tally. The handler tally is recomputed per post, so the drift break is `candidates.slice(1)`.

Two assertions with no break of their own were deleted: the handler test's last-progress equality (always the same object as the done value) and the spec's post-refill row count. Hole-scores `if (breakdown.rejection !== null || score === null)`: dropping only the `score === null` half is not observable (a candidate with `score null` has a rejection), so no test claims it.

## Codegen, build, lint

- codegen: not set.
- build: `npx next build` passed.
- lint: `npx tsc --noEmit && npm run lint:dup` passed, 0 clones, after the final edit.
- `git diff --stat` reviewed; the only files touched are those listed above (no lockfile, no editor files).

## Invariant check

A1 to A3: untouched. `holeScores` reads finished candidates only and adds no number, simulation call or randomness; the unit test is deterministic. Component placement and module-CSS-only emphasis follow the repo rule (no Bootstrap `fw-*` on the same element).

## Unverified assumptions added

None beyond the ticket's (a Worker `postMessage` structured-clones `holeScores`). The Playwright run on the real worker exercised it, and the handler test uses `structuredClone` on each post.

## Defects fixed in code this ticket adds

None found.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: b2beaff70810720e0f101812d324fe401fa00f3e
