# SGS-276 implementer report 7 (rework 1)

- Ticket: SGS-276 (Show the best score per hole value in the Search panel), risk standard
- Branch: `sgs-276-hole-best-scores`, base `origin/main`
- Tip: `887ba3fbcf88d61d83d59569dd5226e81e5e481b` (one plain commit on top of b2beaff)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-276-hole-best-scores`
- Own-commit check: the checkout has no `origin/sgs-276-hole-best-scores` ref (never pushed), so no pre-call record or check applied; `checkout.sh task` reported `reused ... b2beaff`, tip unchanged.

## Rework 1 checklist (the ticket's boxes are ticked)

1. `search-panel.tsx` `HoleRows`: the row now matches `holeScores.find(({ name }) => name === tidy(hole.name))`. `tidy` is exported from `lib/aoe4-build-order/search/template-form.ts` (the one definition, not a copy) and imported in the panel.
2. `search-panel.test.ts` by-name test: renamed to "matches each row to its entry by the name the template uses, ..." and given a `' F '` row (form `G, F, Renamed, '', ' F '`), expecting three score lists and F's values 6 to 9 twice. Fails on raw `hole.name` (2 lists, not 3).
3. `acceptance/aoe4-page-search.spec.ts:269`: the readScores items carry `data-value`; a `readTable` evaluate reads each results row's `V`, `W` and Score cells. New assertions: at least two distinct `V` values in the table (:308); every table row's `V` item in hole row 0 and `W` item in hole row 1 reads `<n>: <number>` (:312); the rank-1 row's `V` and `W` items are `data-top` with text `<value>: <rank-1 Score text>` (:317). Fails on the review's break at `:312` (`table row V=19 W=1`).
4. `ARCHITECTURE.md:34`: the module list now reads "... `optimize.ts` is the seeded search, `random.ts` its random stream, `hole-scores.ts` the best accepted score per hole value, `cli-format.ts` the command's arguments, text and save request, ...", the rest unchanged.

The read in item 3 uses a second `evaluate` (`readTable`) after `readScores`, with the run already done, so the two reads see the same state.

## Files touched

- `lib/aoe4-build-order/search/template-form.ts`: `tidy` is exported.
- `components/apps/aoe4-build-order/search-panel.tsx`: import `tidy`; match on `tidy(hole.name)`.
- `components/apps/aoe4-build-order/search-panel.test.ts`: the by-name test.
- `acceptance/aoe4-page-search.spec.ts`: the stronger assertions.
- `ARCHITECTURE.md`: module list order.

## Tests run

- `npm test`: 142 files passed, 1 skipped; 4678 passed, 2 skipped (the live-blob skips REPO.md accepts). No new test, one test changed.
- Acceptance spec `acceptance/aoe4-page-search.spec.ts`, test at :269. Command, one `run-command.py` call: `link-node-modules.sh . && npm run acceptance:setup && timeout 400 npx playwright test acceptance/aoe4-page-search.spec.ts -g 'best score per scored value'`. Result: 1 passed. It encodes: every evaluated table value has a score in its hole row, the rank-1 values are emphasised with the rank-1 Score, `—` for unscored values, emphasised weight above plain weight, a new Run clears then refills.
- Pre-existing tests edited: none (the by-name test is this ticket's own).

## Doc claims

- `ARCHITECTURE.md` "AoE4 build search" row: "`hole-scores.ts` the best accepted score per hole value", true by `hole-scores.ts:holeScores`; the position is the text the ticket gave.
- No comment added.
- `docs/aoe4-build-order-ui.md` says a "row with no name, or whose name matches no hole of the run ... shows none". With the tidied match it stays true: a name that differs only in whitespace is the run's hole. Unchanged.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` run: `at 887ba3fbcf88d61d83d59569dd5226e81e5e481b 913862d55f5cff97`.

The breaks ran in the `mutate-SGS-276` scratch of the task branch at the tip, never in the task checkout. Provisioned with `link-node-modules.sh .` and `npm run acceptance:setup` (through `run-command.py`, in the scratch). Each file was reset with `git checkout -- <file>` and `git diff --exit-code` printed clean after every break. `tree-record.py` of the task checkout before and after: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; the two match. The scratch was removed.

The panel and spec rows were run in this pass (the scratch was created twice, the second time for the `:244` and `:293` rows; both removals and both before/after records match). The rows for `hole-scores.test.ts` and `search-worker-handler.test.ts` are carried unchanged from report 5: those test files, `hole-scores.ts` and the handler are byte-identical to that pass (this pass changed only `template-form.ts` (an `export`), the panel's match line, the panel test, the spec and `ARCHITECTURE.md`).

Break files: `hole-scores.ts` (hs), `search-panel.tsx` (panel), `search-worker-handler.ts` (handler), `search-run.ts` (run), `search-table-model.ts` (table).

| item | break | failing line |
|---|---|---|
| lib/aoe4-build-order/search/hole-scores.test.ts:23 | hs: `continue` condition without the rejection check | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:23 "ignores a rejected candidate (a value with only rejected candidates is null)" | hs: `continue` condition without the rejection check | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:23 "one with an accepted candidate has its score" | hs: `?? null` to `?? 0` | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| lib/aoe4-build-order/search/hole-scores.test.ts:25 | hs: `continue` condition without the rejection check | lib/aoe4-build-order/search/hole-scores.test.ts:25 |
| lib/aoe4-build-order/search/hole-scores.test.ts:26 | hs: `point[name]` to `point.A` | lib/aoe4-build-order/search/hole-scores.test.ts:26 |
| lib/aoe4-build-order/search/hole-scores.test.ts:29 | hs: `values.map` to `[...values].sort().map` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "reports a never-evaluated value as null" | hs: `?? null` to `?? 0` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "keeps the template hole order" | hs: `template.holes.map` to `[...template.holes].reverse().map` | lib/aoe4-build-order/search/hole-scores.test.ts:33 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "keeps each hole's value order" | hs: `values.map` to `[...values].sort().map` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:29 "whatever order the candidates arrive in" | hs: loop only over `[...candidates].reverse().slice(0, 1)` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| lib/aoe4-build-order/search/hole-scores.test.ts:33 | hs: hole order reversed | lib/aoe4-build-order/search/hole-scores.test.ts:33 |
| lib/aoe4-build-order/search/hole-scores.test.ts:34 | hs: `?? null` to `?? 0` | lib/aoe4-build-order/search/hole-scores.test.ts:34 |
| lib/aoe4-build-order/search/hole-scores.test.ts:35 | hs: `point[name]` to `point.A` | lib/aoe4-build-order/search/hole-scores.test.ts:35 |
| lib/aoe4-build-order/search/hole-scores.test.ts:39 | hs: `if (held === undefined \|\| score > held)` to `if (true)` (latest score replaces; the rejected alternative) | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:39 "takes the highest score per value, not the latest" | hs: `score > held` to `score < held` (lowest kept) | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| claim lib/aoe4-build-order/search/hole-scores.test.ts:39 "equal top scores in two values each with its own number" | hs: record a value only when it beats the maximum over all values | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| lib/aoe4-build-order/search/hole-scores.test.ts:41 | hs: `if (true)` (latest wins) | lib/aoe4-build-order/search/hole-scores.test.ts:41 |
| lib/aoe4-build-order/search/hole-scores.test.ts:42 | hs: `point[name]` to `point.A` | lib/aoe4-build-order/search/hole-scores.test.ts:42 |
| lib/aoe4-build-order/search/hole-scores.test.ts:45 | hs: `values:` to `candidates.length === 0 ? [] : values.map(...)` | lib/aoe4-build-order/search/hole-scores.test.ts:46 |
| lib/aoe4-build-order/search/hole-scores.test.ts:46 | hs: `values:` to `candidates.length === 0 ? [] : values.map(...)` | lib/aoe4-build-order/search/hole-scores.test.ts:46 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:217 | handler snapshot: `holeScores: []` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "posts holeScores on every progress" | handler snapshot: `candidates.length < 6 ? [] : holeScores(...)` | components/apps/aoe4-build-order/search-worker-handler.test.ts:231 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "and on done" | handler snapshot: `holeScores: []` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "at done equals holeScores over the run candidates (a drifting tally fails)" | handler snapshot: `holeScores(template, candidates.slice(1))` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:217 "for a template with two holes" | hs: `template.holes.map` to `[...template.holes].reverse().map` | components/apps/aoe4-build-order/search-worker-handler.test.ts:222 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:222 | hs: hole order reversed | components/apps/aoe4-build-order/search-worker-handler.test.ts:222 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:223 | hs: `?? null` to `?? 0` (no null left) | components/apps/aoe4-build-order/search-worker-handler.test.ts:223 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:224 | hs: `best.get(value) ?? null` to `null` | components/apps/aoe4-build-order/search-worker-handler.test.ts:224 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:228 | handler snapshot: `holeScores(template, candidates.slice(1))` | components/apps/aoe4-build-order/search-worker-handler.test.ts:228 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:230 | handler snapshot: `if (at - lastPostAt < SEARCH_PROGRESS_INTERVAL) return;` to `return;` | components/apps/aoe4-build-order/search-worker-handler.test.ts:230 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:231 | handler snapshot: `candidates.length < 6 ? [] : holeScores(...)` | components/apps/aoe4-build-order/search-worker-handler.test.ts:231 |
| components/apps/aoe4-build-order/search-panel.test.ts:223 | panel HoleValueScores: `shown(best)` to `String(best)` | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 "its best score rounded as the table shows it" | panel HoleValueScores: `shown(best)` to `String(best)` | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 "a null best as a dash" | panel HoleValueScores: null branch `'—'` to `'0'` | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 "emphasises every tied top value" | panel HoleValueScores: emphasise only the first value equal to the top | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| components/apps/aoe4-build-order/search-panel.test.ts:225 | panel HoleValueScores: any of the three breaks above | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| components/apps/aoe4-build-order/search-panel.test.ts:233 | panel HoleValueScores: `emphasised` true for an all-null hole | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:233 "a dash for each value of a hole whose bests are all null" | panel HoleValueScores: null branch `'—'` to `'0'` | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:233 "emphasises none" | panel HoleValueScores: `emphasised` true for an all-null hole | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| components/apps/aoe4-build-order/search-panel.test.ts:235 | panel HoleValueScores: either break above | components/apps/aoe4-build-order/search-panel.test.ts:235 |
| components/apps/aoe4-build-order/search-panel.test.ts:241 | panel HoleRows: `tidy(hole.name)` to raw `hole.name` (the rejected alternative, matching the typed text) | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:241 "matches each row to its entry by the name the template uses" | panel HoleRows: `tidy(hole.name)` to raw `hole.name` (a `' F '` row then shows no scores: 2 lists, not 3) | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:241 "shows nothing for a renamed row" | panel HoleRows: match `?? holeScores[0]` (a renamed row then shows a list: 5 lists) | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:241 "shows nothing for a row with an empty name" | panel HoleRows: match `?? holeScores[0]` (the empty-name row then shows a list) | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| components/apps/aoe4-build-order/search-panel.test.ts:243 | panel HoleRows: raw `hole.name` (2 lists, not 3) | components/apps/aoe4-build-order/search-panel.test.ts:243 |
| components/apps/aoe4-build-order/search-panel.test.ts:244 | panel HoleRows: match by name length (`name.length === tidy(hole.name).length`; counts stay 3, values wrong) | components/apps/aoe4-build-order/search-panel.test.ts:244 |
| components/apps/aoe4-build-order/search-panel.test.ts:252 | panel HoleRows: keeps the last non-empty scores in a global | components/apps/aoe4-build-order/search-panel.test.ts:252 |
| components/apps/aoe4-build-order/search-panel.test.ts:261 | panel ResultTable returns null for a failed run | components/apps/aoe4-build-order/search-panel.test.ts:261 |
| components/apps/aoe4-build-order/search-panel.test.ts:262 | panel HoleRows reads scores only when `run.status === 'done'` | components/apps/aoe4-build-order/search-panel.test.ts:262 |
| acceptance/aoe4-page-search.spec.ts:269 | see the rows below | acceptance/aoe4-page-search.spec.ts:293 | panel HoleRows: `scores={i > 0 ? undefined : holeScores.find(...)}` (only hole row 0 lists scores) | acceptance/aoe4-page-search.spec.ts:293 |
| claim acceptance/aoe4-page-search.spec.ts:269 "a score for each evaluated value in each hole row" | panel: `scores.values.slice(0, 1).map` (one value per hole row) | acceptance/aoe4-page-search.spec.ts:295 |
| claim acceptance/aoe4-page-search.spec.ts:269 "a score for each evaluated value in each hole row" (every table value, not only the top) | panel: `best === null \|\| !emphasised ? '—' : shown(best)` (the review's break; a non-top table row reads `19: —`) | acceptance/aoe4-page-search.spec.ts:312 |
| claim acceptance/aoe4-page-search.spec.ts:269 "`—` for a value the run did not score" | panel: null branch `'0'` | acceptance/aoe4-page-search.spec.ts:305 |
| claim acceptance/aoe4-page-search.spec.ts:269 "the emphasised value has a larger computed font-weight" | panel: `emphasised && styles.topScore` to `false` (data attribute stays) | acceptance/aoe4-page-search.spec.ts:303 |
| claim acceptance/aoe4-page-search.spec.ts:269 "starting a new Run clears the scores" | run start: keep the previous run's `holeScores` in the running progress | acceptance/aoe4-page-search.spec.ts:321 |
| claim acceptance/aoe4-page-search.spec.ts:269 "and then refills them" | run handle: blank `holeScores` from the second run on | acceptance/aoe4-page-search.spec.ts:322 |
| acceptance/aoe4-page-search.spec.ts:293 | panel: `scores.values.slice(0, 1).map` (hole rows still 2, so the line cannot fail on this) ; the check is the row count: a render of one hole row | acceptance/aoe4-page-search.spec.ts:295 |
| acceptance/aoe4-page-search.spec.ts:295 | panel: `scores.values.slice(0, 1).map` | acceptance/aoe4-page-search.spec.ts:295 |
| acceptance/aoe4-page-search.spec.ts:297 | panel: text always `—` | acceptance/aoe4-page-search.spec.ts:297 |
| acceptance/aoe4-page-search.spec.ts:298 | panel: text `score <n>` (not numeric) | acceptance/aoe4-page-search.spec.ts:298 |
| acceptance/aoe4-page-search.spec.ts:300 | panel: `emphasised = false` | acceptance/aoe4-page-search.spec.ts:300 |
| acceptance/aoe4-page-search.spec.ts:302 | panel: `emphasised = true` | acceptance/aoe4-page-search.spec.ts:302 |
| acceptance/aoe4-page-search.spec.ts:303 | panel: `emphasised && styles.topScore` to `false` | acceptance/aoe4-page-search.spec.ts:303 |
| acceptance/aoe4-page-search.spec.ts:305 | panel: null branch `'0'` | acceptance/aoe4-page-search.spec.ts:305 |
| acceptance/aoe4-page-search.spec.ts:308 | table model: `progress.best.slice(0, 1).map` (the table holds one row, one distinct `V`) | acceptance/aoe4-page-search.spec.ts:308 |
| acceptance/aoe4-page-search.spec.ts:312 | panel: `best === null \|\| !emphasised ? '—' : shown(best)` (`table row V=19 W=1` reads `19: —`) | acceptance/aoe4-page-search.spec.ts:312 |
| acceptance/aoe4-page-search.spec.ts:317 | panel: `Math.min` for the top (the rank-1 item is no longer top), and `shown(best + 0.5)` (text differs from the rank-1 Score) | acceptance/aoe4-page-search.spec.ts:317 |
| acceptance/aoe4-page-search.spec.ts:321 | run start: keep the previous `holeScores` | acceptance/aoe4-page-search.spec.ts:321 |
| acceptance/aoe4-page-search.spec.ts:322 | run handle: blank `holeScores` from the second run on | acceptance/aoe4-page-search.spec.ts:322 |

A further limit: `tidy(hole.name)` replaced by `hole.name.trim()` still passes the by-name test (a name with inner repeated whitespace is not in the test's data). The ticket's criterion names only surrounding whitespace, so this was left; a hole name with inner whitespace cannot be a template hole name anyway.

## Codegen, build, lint

- codegen: not set.
- build: `npx next build` passed.
- lint: `npx tsc --noEmit && npm run lint:dup` passed (0 clones).
- `git diff --stat origin/main` of this pass: the five files above only.

## Invariant check

A1 to A3 untouched: the diff is a name match in the panel, an `export`, a test, a spec and a doc line.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds

- `search-panel.tsx` `HoleRows`: a row whose name differs from the run's hole name only in surrounding whitespace showed no scores. Fixed with `tidy`; test: `search-panel.test.ts` by-name test, `' F '` row.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 887ba3fbcf88d61d83d59569dd5226e81e5e481b
