# SGS-255 review 6

- Ticket: SGS-255 (Feature, risk standard, milestone M17)
- Branch `sgs-255-search-view`, tip `0e352f93b606bc040214f8ff24ba891c26521651`, base `origin/main` (`759ac2f`), not stacked
- Mode: first review of the branch (full diff `origin/main...HEAD`, 10 files)
- Scratch: `worktrees/review-sgs-255-search-view`

## Blocking findings

1. `components/apps/aoe4-build-order/search-panel.tsx:64` - correctness (spec gap) - in state `issues`, the panel locates each issue with `locateTemplateIssue(issue, run.formLines, form)`, where `form` is the live form. `formLines` and the issue line come from the form as composed at Run. Any form edit that adds or removes a `#search` line before the issue line (typing a Name, filling an earlier empty hole row, setting an age deadline) shifts `formLayout`, so the issue lands on the wrong field and the entry names the wrong field. Reproduced with a probe in the scratch (deleted afterwards). Run the default form with `budget: '0'`: the issue is at template line 5, `formLines` 6, and it locates to `budget`. Then type `My search` into Name, which is reachable in production because the issue list stays up until the next Run. The same issue now locates to `stallSeconds`. The rendered entry reads `Stall (seconds): budget 0 is outside 1..20000`, and the Stall input, not Budget, gets `aria-invalid="true"`. Why it matters: the user is sent to the wrong field to fix the error. Direction: this follows the design's Callers row (`locateTemplateIssue` ... "form from the panel"), and the ticket's `issues` state carries no form copy, so the fix needs a spec decision (see Spec gaps). Once decided, add a criterion, for example `criterion: new: in state issues, an issue at a form line still names and marks the field it was reported on after a form edit that adds a #search line above it (a test sets Name after the issues state and expects the Budget issue on search-budget, not search-stallSeconds)`.
2. `components/apps/aoe4-build-order/search-run.ts:35` - checklist(AoE4 build order: no copied helper) - `copyForm` repeats, token for token, the form clone in `lib/aoe4-build-order/search/template-form.ts:166` (`{ ...form, holes: form.holes.map((hole) => ({ ...hole })), ageBy: { ...form.ageBy } }`). REPO.md's AoE4 checklist makes a helper copied from another `lib/aoe4-build-order/` module blocking, because copies drift. If `SearchForm` gains another nested field, one copy will share a reference while the other does not, and `template.form` would then change under a later edit (criterion 2). Direction: use one source. Either export a `copySearchForm(form)` from `template-form.ts` and call it from both `importSearchDirectives` and `start`, or use `structuredClone(form)` in `start` and drop `copyForm`. The test at `search-run.test.ts:74` already fails if the copy is shallow.

## Acceptance criteria

1. `parseTemplateSeconds` vs the parser: **pass**. `template.test.ts:481` compares `15:30` and `60:00` with `templateOf(...).durationSeconds`. `:485` checks `10:60`, `abc` and `''` return null and that the parser rejects line 4 (probe: each message is a time message, e.g. `expected a time as m:ss, got '10:60'`).
2. (respec 1) start request and running state: **pass**. `search-run.test.ts:57` covers one post, composed text, a new runId, the empty progress, `durationSeconds` 930 and the name `'  A  '` trimmed to `A`. `:74` covers the form copy after mutating holes, ageBy and category.
3. (respec 1) messages: **pass**. Covered by `:94`, `:103` (done terminates), `:111`, `:120` (error keeps the last progress and the template) and `:131`.
4. stale runId: **pass**. Covered by `:150` (second start, old worker's progress/done/error/onerror; first worker terminated at `:71`), `:165` and `:174`.
5. stop / dispose: **pass**. Covered by `:193`, `:202` (idle/done/issues/stopped, no onChange) and `:219`.
6. (respec 1) createWorker throw / onerror: **pass**. Covered by `:237` (null progress and template after an earlier progress; no worker left) and `:248`/`:257`.
7. (respec 1) `#search` start during a run: **pass**. `:290` checks that the old worker is terminated and that its later progress, done, error and onerror leave `issues`. Code: `search-run.ts:76-77` bump the runId and call `end()` before the directive path.
8. `#search` lines in the body: **pass**. `:268` covers two lines (inside `#if`, after build text), `formLines + line`, the exact message, `createWorker` not called and the `locateTemplateIssue` agreement.
9. `searchTableModel`: **pass**. `search-table-model.test.ts` covers the order, the W/F/B key order, the spend headers, the float penalty, the ages, the summary with and without budget, the three stop reasons, the rejections and the empty state. Form copy against the live form: `search-panel.test.ts:161`, where the live form is military and the kept copy is buildings, expects `buildings spent by 15:00`.
10. `SearchPanelView` static render: **pass** for every listed case (`search-panel.test.ts:57-201`). Finding 1 is a case the criterion does not name.
11. `addHole` / `removeHole`: **pass** (`:207`, `:214`).
12. tsc, lint:dup, npm test, Node-only tests, no edited assertion: **pass**. I ran each in the scratch: `tsc --noEmit` clean; jscpd 0 clones; `npm test` 128 files passed, 1 skipped, 4202 tests passed, 2 skipped (the REPO.md live-blob skip). No vitest `environment` is set, so the default node environment applies. `template.test.ts` changes only its import line and adds a `describe`.
13. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1 (game numbers from data): holds. The only literals are the UI cap `MAX_HOLES = 16` (the design's) and `DEFAULT_SEARCH_FORM.durationText`. The hole-values aria-label examples are syntax hints, not game numbers.
- A2 (resources never negative): holds; nothing here pays.
- A3 (deterministic): holds. There is no `Math.random`, `Date.now` or timer in the three new modules, and `runId` is a counter.
- S1-S3: no cross-app import. Hole rows are capped at 16, and the budget is capped by the parser (`1..20000`).

## Mutation record

- `mutation-items.sh check <task checkout> origin/main SGS-255-implementer-5.md` (no `--skip-hash`, since no acceptance-test report exists) printed nothing and exited 0. Every item has an item row and the hash is current.
- I read every claim row against its failing assertion, and each one checks its claim. One weak spot, non-blocking: the `template.test.ts:485` name says "rejects with a time issue", but the assertion checks only `['directive', 4]`, not the message. For these fixed inputs the only possible rejection is the time (probe above).
- No break was recorded against code that changed later: the last two commits touch only test files, and the record is at the tip.

## Lint

- `npx tsc --noEmit`: clean. `npm run lint:dup`: 0 clones (239 files). There is no ESLint config (REPO.md Tooling gaps).
- `npx next build`: passes.

## Bot reconciliation

- `reviewBot.cli` is empty and there is no `rulesFile`, so this section did not run.

## UI inspection

- Not run. `SearchPanel` is not mounted on any page in this ticket (SGS-256 mounts it), so no URL renders it, and `commands.preview` has no view to load. I judged the UI from the code and the static render. The CSS module and Bootstrap classes are never mixed on one element, and conditional classes use `cn` (`search-panel.tsx:251`).

## Non-blocking notes

- `search-panel.tsx:213`: hole rows are keyed by index (`key={i}`). Removing a middle row keeps focus on the same index rather than the same hole. The inputs are controlled, so values stay correct.
- `search-panel.tsx:61`: move issues keep their body line numbers after later body edits, until the next Run clears them (`:442`). The design says nothing on this.
- `search-run.ts:107`: `stop()` after `dispose()` with state `running` still calls `onChange` with `stopped`. The panel cannot reach this because it disposes on unmount.
- `search-table-model.ts:43`: `breakdown.score ?? 0`. An accepted candidate always has a score, so the `0` is never shown. The implementer also noted that the `not reached` age branch has no test, which is acceptable since no criterion names it.
- `search-table-model.ts:46`: the spend and age header strings are also React keys (`search-panel.tsx:348`). A template with a repeated score time (`15:00 15:00`), if the parser accepts one, would give duplicate keys.

## Coverage

- Reviewed: `search-run.ts`, `search-table-model.ts`, `search-panel.tsx`, `search-panel.module.css`, `search-test-helpers.ts`, `lib/aoe4-build-order/search/template.ts` and the four test files.
- Compared against `compare-panel.tsx` and its test, `issue-list.tsx` and `build-input.tsx:110/171` (aria-invalid and role patterns), `template-form.ts` (`locateTemplateIssue`, `importSearchDirectives`, `formLayout`), `cli-format.ts` (rejection names; none to reuse) and design/M17.md (Contracts, Callers, Behavior rules).
- Doc claims checked: the `parseTemplateSeconds`, `searchTableModel` and `acceptedEntry` comments are all true. No doc file changed.
- REPO.md Review checklist: I ran "Every diff" `next build`. No page is touched, so I loaded none. I applied the "AoE4 build order" section; that is where finding 2 comes from. The UI-screenshot steps did not apply because the panel is unmounted.
- Not reviewed: runtime behavior in a browser (the panel is unmounted). The ticket's Unverified assumptions about `terminate()` and `onerror` still stand.

## Spec gaps

- design/M17.md Callers row `locateTemplateIssue` ("form from the panel") and the ticket's `SearchRunState` `issues` variant (no form copy): the spec must decide which form issues in state `issues` are located against. Option (a): the form as composed at Run, by adding `form` (the Run copy) to the `issues` state as the ticket already did for `running`/`done`/`stopped`/`failed`, with the panel passing that copy. Option (b): the live form, plus a rule for when it no longer matches, for example clearing run issues on any form edit. Under today's contract, an edit such as typing a Name moves a Budget issue onto Stall (finding 1). The designer or ticket stage should decide this; it changes a design contract row.

## Verdict
verdict: NEEDS_SPEC
tip: 0e352f93b606bc040214f8ff24ba891c26521651
