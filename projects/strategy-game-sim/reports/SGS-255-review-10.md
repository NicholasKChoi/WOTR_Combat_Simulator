# SGS-255 review 10

- Ticket: SGS-255 (Feature, risk standard, milestone M17), Re-spec 2
- Branch `sgs-255-search-view`, tip `7a563e2f4e0699e3f89fcf24c26343d9611b5fb3`, base `origin/main`, not stacked
- Mode: full review. Review 6 (NEEDS_SPEC at `0e352f9`) was this gate's own bounce, so no approved tip exists and delta mode does not apply. I read the rework delta `0e352f9..HEAD` (5 files) line by line. I re-checked the rest of the branch (`origin/main...HEAD`, 11 files) against the revised criteria and re-ran every command.
- Scratch: `worktrees/review-sgs-255-search-view`

## Blocking findings

None.

## Acceptance criteria

1. `parseTemplateSeconds` vs the parser: **pass**. `template.test.ts:481` compares `15:30` and `60:00` with `templateOf(...).durationSeconds`. `:485` checks that `10:60`, `abc` and `''` give null and that the parser rejects line 4. The code did not change since review 6.
2. (respec 1) start request and running state: **pass**. `search-run.test.ts:57` covers one post, the composed text, a new runId, `evaluated` 0, `durationSeconds` and the trimmed `'  A  '`. `:74` covers the form copy after a mutation. `copySearchForm` (`template-form.ts:164`) copies `holes` and `ageBy` as deeply as the dropped `copyForm` did.
3. (respec 2) state follows the messages: **pass**. `:94` covers progress. `:103` covers done, including that it terminates the worker (`:108`). `:111` covers the `issues` message. It starts with a mutable copy, changes `name` and `holes[0].name` after `start`, and expects `form: FORM` and one terminate. Code: `search-run.ts:67` passes `template.form`, the copy taken at `:90`. `:123` and `:134` cover error with the last progress and the template.
4. stale runId: **pass**. `:153`, `:168` and `:177` cover it, and the first worker is terminated (`:71`).
5. stop / dispose: **pass**. `:196`, `:205` and `:222` cover it.
6. (respec 1) createWorker throw / onerror: **pass**. `:240` covers the throw with null progress and template after an earlier progress. `:251` and `:260` cover onerror.
7. (respec 1) `#search` start during a run: **pass**. `:297`. Code: `search-run.ts:74-75` bumps the runId and calls `end()` before the directive path.
8. (respec 2) `#search` lines in the body: **pass**. `:271` covers two lines, `formLines + line`, the exact message and `form: FORM` after the passed form is mutated (`:273-276`). It also covers zero `createWorker` calls (`:289`) and the `locateTemplateIssue` agreement (`:291`). Code: `search-run.ts:80` uses `copySearchForm(form)`.
9. `searchTableModel`: **pass**. `search-table-model.test.ts` is unchanged since review 6. The form-copy-versus-live-form check is still at `search-panel.test.ts:170-175`.
10. `SearchPanelView` static render: **pass** for every listed case (`search-panel.test.ts:57-209`). Only the `issuesState` helper changed; it now builds `run.form`, which defaults to the live form.
11. (respec 2) issue stays on its field after an edit made after Run: **pass**. `search-panel.test.ts:79` sets the run form to `DEFAULT_SEARCH_FORM` and the live form to Name `Mine`. It first asserts that the edit adds a form line (`:82`). It then expects the entry to name Budget (`:84`) and `search-budget` to be the only `aria-invalid` tag (`:85`). Code: `search-panel.tsx:64` locates against `run.form`, and `listIssues` no longer receives the live form. Review 6's probe showed that the live-form variant puts this issue on `stallSeconds`, so `:84` fails under the rejected alternative, which matches the implementer's record.
12. `addHole` / `removeHole`: **pass**. `search-panel.test.ts:216` and `:223`.
13. tsc, lint:dup, npm test, Node-only, no edited existing assertion: **pass**. I ran each in the scratch: `tsc --noEmit` clean; jscpd 0 clones over 239 files; `npm test` 128 files passed and 1 skipped, 4203 tests passed and 2 skipped (the REPO.md live-blob skip). The only pre-existing test file the diff touches, `template.test.ts`, changes its import line and adds a `describe` block. `search-run.test.ts` and `search-panel.test.ts` are new in this ticket.
14. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1: holds. The delta adds no literal.
- A2: holds. Nothing in the diff pays for anything.
- A3: holds. The delta adds no clock, random source or timer.
- S1-S3: hold. There is no cross-app import, and nothing changed in the caps.

## Contract

- The `SearchRunState` `issues` variant now matches design/M17.md:76 (`form: SearchForm`). The panel's use matches the Callers row at :99 and the Behavior row at :154 (locate against the state's form copy).
- Shared clone: `copySearchForm` is exported from `template-form.ts:164`. `importSearchDirectives` (`:170`) and `start` (`search-run.ts:80`, `:90`) all call it, and the local `copyForm` is gone. This clears review 6's finding 2. `importSearchDirectives` gives the same results: same clone, and `template-form.test.ts` passes.
- Scope: `template-form.ts` changes only the clone, as Re-spec 2 allows. No page, docs or acceptance spec changed.

## Mutation record

- `mutation-items.sh check <task checkout> origin/main SGS-255-implementer-5.md SGS-255-implementer-9.md` printed nothing and exited 0. No `--skip-hash` was used, because there is no acceptance-test report for this ticket. Every item has an item row and the newest hash is current.
- New rows read against their assertions: `search-run.test.ts:111` (claim "the form at start") fails at `:119` on the uncopied form and on a replaced form; `:279` fails on the uncopied `#search`-path form; `search-panel.test.ts:79` fails at `:84` on the live-form variant (the rejected alternative), and `:82` fails if Name writes no line. Each failing line is the item's own assertion.
- Earlier rows: the production lines they break in `search-run.ts` moved by 2 when `copyForm` was dropped, and the implementer remapped them. No row's broken code changed in meaning. The `template.form` copy is now `copySearchForm`, which `:74`/`:83` still checks.

## Lint

- `npx tsc --noEmit` clean. `npm run lint:dup`: 0 clones. There is no ESLint config (REPO.md Tooling gaps).

## Bot reconciliation

- `reviewBot.cli` and `rulesFile` are empty, so this section did not run.

## UI inspection

- Not run. `SearchPanel` is still not mounted on any page (SGS-256 mounts it), so no preview URL renders it. The delta changes no markup or CSS; only the form argument passed to `locateTemplateIssue` changed.

## Non-blocking notes

- `search-run.test.ts:113-116` and `:273-276` repeat the same four setup lines: a mutable copy of `FORM`, `start`, then mutating `name` and `holes[0].name`. `:76-79` is close to them. These are two identical blocks, below the three-block rule. A `startThenEdit(controller, body)` helper would remove the copy if a third case is added.
- `search-panel.tsx:221`: hole issues are located against the run form but mark the live row by index. If a hole row above is removed after Run, the mark moves to the next row. The ticket marks by index, and no criterion covers removing a row after Run.
- design/M17.md:23 lists the exports of `template-form.ts` without `copySearchForm`. The ticket allows the export; the design's module row could add it when SGS-256 updates the docs.
- The notes from review 6 still stand: `key={i}` hole rows, move issues keeping their line numbers until the next Run, `stop()` after `dispose()`, `score ?? 0`, and header strings used as React keys.

## Coverage

- Reviewed: the full delta (`search-run.ts`, `search-panel.tsx`, `template-form.ts`, `search-run.test.ts`, `search-panel.test.ts`), plus the branch's remaining files as they bear on the revised criteria (`search-table-model.ts` and its test, `template.ts` and its test, `search-test-helpers.ts`, `search-panel.module.css`).
- Compared against design/M17.md (Contracts :76, Callers :99, Behavior :154), Re-spec 2, review 6 and `template-form.ts` (`importSearchDirectives`, `locateTemplateIssue`).
- Doc claims: the delta adds no doc or comment. The implementer's Doc claims list says the same.
- REPO.md Review checklist: I applied the AoE4 build order section. The copied-helper item now passes, and the UI screenshot steps do not apply because the panel is unmounted. For "Every diff", I ran `npx next build` in the scratch at this tip and it passed. No page is touched, so I loaded none.
- Not reviewed: runtime behavior in a browser (the panel is unmounted). The ticket's Unverified assumptions about `terminate()` and `onerror` still stand.
- Out of scope, for the manager: implementer report 9 says it overwrote the untracked file `$FACTORY_DIR/worktrees/mutate-run.sh` (now `echo skip`), and the file's earlier contents are lost.

## Verdict
verdict: APPROVE
tip: 7a563e2f4e0699e3f89fcf24c26343d9611b5fb3
