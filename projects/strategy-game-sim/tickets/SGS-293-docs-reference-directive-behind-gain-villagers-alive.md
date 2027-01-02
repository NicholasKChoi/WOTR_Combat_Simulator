# SGS-293: Docs and help text: reference directive, behind, tolerance, protect, gain, villagersAlive

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: none
- **LOC estimate**: 20 (`page-help.tsx` Search paragraph plus its test, business logic only; the rest is markdown)
- **Depends on**: SGS-290, SGS-292
- **On merge**: none
- **Source**: design/M22.md (Criteria map M22.6; Layouts "Sample template"); criterion M22.6; plan M22-20270101 outline H

## Context

M22 adds the reference directives, the behind check, tolerance and protect, the `gain` score, the `villagersAlive` series, the CLI reference loading and output, and the Search view's reference controls, columns and chart. The docs still say the search "has no reference-build constraint yet", that `--site` is unused without `--save`, and that a search with no best prints no build. This ticket rewrites every such statement against the code as built, and adds a short paragraph to the page's help dialog. The one owner-visible change is that dialog text, so the type is Feature, not Docs or Chore.

## Scope

Write every statement against the code at the merged end state of SGS-286 to SGS-292, not from the design: where they differ, the code wins and the report says so. Describe rules, not measured results; a sample-search result (best values, counts) is not quoted. Markdown paths are in the code repo.

- `docs/aoe4-build-order-search.md`
  - Introduction / "Everything here is deterministic": a search with a reference is deterministic for the same reference text; a `reference build` is loaded once at the start, so a build edited later gives a different search.
  - "`#search` directives" table: rows for `reference none|current|build <id>|line <paste line>`, `grid`, `tolerance`, `protect` and `score gain`, with each form's meaning and default, and the rule that `grid`, `tolerance`, `protect` and `score gain` need a reference. The `score` row's category list and its "spend term" wording gain `gain` (no `at` times).
  - "Issues": the `reference` code and what produces it (missing or unloaded reference text, an id of neither form, reference text the paste parser rejects, a civ that differs from the template's); the `directive` row gains duplicate or mixed reference lines and the grid, tolerance and protect range rules.
  - "Scoring": the grid (first time N to the largest multiple of N within the duration, each time reading the last sample at or before it), the reference simulated once and not counted against the budget, the `behind` check (age lateness against the tolerance seconds, then military spend shortfall against the tolerance resources over the `protect` window; ages are checked whatever the window), `behind` in the rejection order after `invalid`, `age` and `stall`, behind and gain kept on a candidate rejected for age or stall, and `gain` (the mean military lead over the whole grid, in resources; may be negative; with `score gain` the score is gain minus the float penalty). The statement "a rejected candidate ... its score is empty" stays true; the sentence on which terms a rejected candidate keeps now includes behind and gain.
  - "The optimizer": steering toward less-behind points while nothing is feasible, the least-behind order (never-reached ages, then age lateness over the tolerance, then spend over the tolerance, ties to the earlier candidate), and the least-behind result that is reported whether or not a best exists.
  - "The runner": the `--site` row and the sentence that network access is only for `--save` (both become untrue: a `reference build` is fetched from the site); the `reference current` line is rejected on the command line; "Output" (candidate lines gain the gain and behind text, the summary gains `reference:`, `gain:` and `behind:` lines, and "When no candidate passed, the summary ... with no best text" now has the least-behind lines); "Exit codes" 1 (a reference build that cannot be loaded) and 3 (least-behind printed, nothing saved). Describe the forms of the behind text as the code prints them.
- `docs/aoe4-build-order-ui.md`, "Searching from the page": the reference controls and their visibility by source, the default source (the current build) and that a stored template from before M22 opens with it, source `none` kept on reopen, the build field taking an id or a page link, the saved build loaded once at Run and the load-failure issue, the `gain` option shown without a reference and rejected by the parser; the results table's `Behind` and `Gain` columns and the absent spend columns for `gain` (the sentence listing the table's columns becomes untrue); the least-behind table and note with Apply and Add to set disabled for it; the curve chart, its row selection and how the selection follows the candidate index; the empty-table text when rows exist only as least-behind; the Tab order sentence ("The Search view's Tab order is the form fields ...") gains the new fields. The "Help dialog" section says the doc does not repeat the dialog's text, so it needs no edit. No behavior is stated that the code does not have.
- `docs/aoe4-build-order.md`: the opening paragraph's list of result series ("produced, gather rates, resources gathered, floating resources, spending and population") gains villagers alive, counting gathering, idle, walking and building villagers. The field's full description is in `docs/aoe4-build-order-format.md` (written by the engine ticket); this ticket only checks that bullet agrees with the code and with the new sentence.
- `data/aoe4-build-order/README.md`, "Improving on a build you play": replace the paragraph that says the search "has no reference-build constraint yet" (and its partial workaround) with the directives as built, quoting the sample template (new in SGS-290) `data/aoe4-build-order/search/english-reference-dominance.search.txt` (the quoted lines match the file). Step 3's description of gain ("the area between their military spend curve and the reference's") and of the grid and behind rules are brought in line with the code: gain is the mean military lead over the grid, villagers and banked resources are recorded but not constrained, and the tolerance and protected-window suggestions in "What it finds, and what it does not" point to the `tolerance` and `protect` directives. The calibration advice stays.
- `components/apps/aoe4-build-order/page-help.tsx`, the Search paragraph of the `help-editors` section: add two or three sentences saying that a build can be searched against a reference (the current build, a saved build or pasted text), that a candidate behind it by more than the tolerance is rejected, that the table then shows Behind and Gain, and that when nothing passes the least-behind builds are shown with a chart. The existing first sentence ("The Search view tries many versions of the build ...") stays as it is, because `page-help.test.ts` pins it. Plain sentences, no jargon beyond what the page labels use.
- `components/apps/aoe4-build-order/page-help.test.ts`: a case for the added text, in the style of its neighbouring cases (strip the tags from the section, match the sentences).
- `lib/aoe4-build-order/README.md`, "Build search" module map: entries for `search/reference.ts` (curves, behind, gain, least-behind order) and the changes to `search/template.ts` (reference directives), `search/score.ts`, `search/optimize.ts`, `search/cli-format.ts` (the build loader and the new lines), `search/template-form.ts` and `search/worker-protocol.ts`; the page list gains `reference-loader.ts` and `search-curves.tsx` and the changed `search-run.ts`, `search-panel.tsx` and `search-table-model.ts`. The module map's statement that the result series live in `model.ts` needs no edit.
- `ARCHITECTURE.md`: the "AoE4 build search" row and the "AoE4 page search" row name the new modules (`reference.ts`, `reference-loader.ts`, `search-curves.tsx`) and what each owns; the browser-safe statement stays true and is not edited.
- `README.md`, Apps table row for `npm run build-search`: "Network access only for `--save`" becomes untrue (a `reference build` is also fetched); say so.

Searches done (`origin/main` 5f8daa8): `--site`, "unused without", "reference-build", "no reference", "only for `--save`" over `*.md`, `*.ts`, `*.tsx` found `docs/aoe4-build-order-search.md` (the `--site` row, the runner paragraph), `data/aoe4-build-order/README.md`, `README.md` and the `cli-format.ts`/`cli-run.ts` comments, which SGS-290 edits. Tests that read docs: none. `page-help.test.ts` pins the Search sentence and the section title, both kept. Any other statement found while writing, that a merged ticket made untrue (for example `docs/aoe4-build-order-format.md` outside the `villagersAlive` bullet), is fixed here and named in the report.

**Out of scope:** any change to code other than `page-help.tsx` and its test; the field bullet of `villagersAlive` in `docs/aoe4-build-order-format.md` and the OpenAPI JSON (SGS-286); doc comments inside source files (each code ticket updated its own); the Optuna objectives, saving a template with a build and replay calibration (later backlog items); quoting a measured result of the sample search.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Every statement in Scope's doc list is written against the code as merged: each directive form, default, range and issue the search doc states is one the parser gives (the reviewer reads each against the parser), and the behind, gain, steering and least-behind rules agree with the reference measure, the score and the optimizer.
- [ ] No doc under `docs/`, `data/aoe4-build-order/README.md`, `README.md` or `ARCHITECTURE.md` still says the search has no reference-build constraint, that `--site` is unused without `--save`, that network access is needed only for `--save`, or that a search with no passing candidate prints no build text. The base has each of these.
- [ ] The search doc's directive table has a row for every new directive, the Issues table names the `reference` code, and Output and Exit codes describe the new CLI lines and the exit 1 and exit 3 cases.
- [ ] The UI doc describes the reference controls and their visibility by source, the Behind and Gain columns, the least-behind table, the chart and its selection, and the new Tab order, each as the code behaves (the reviewer opens the Search view to check them).
- [ ] The quoted sample template in `data/aoe4-build-order/README.md` matches the sample template file, and the README's gain description agrees with the gain the search computes.
- [ ] `lib/aoe4-build-order/README.md` and `ARCHITECTURE.md` name the new modules and changed ones; every module they name exists at the merged tree.
- [ ] A `page-help.test.ts` case passes on the added help text: it finds the reference, the rejection for being behind, the Behind and Gain columns and the least-behind builds in the `help-editors` section, and fails when the added sentences are removed. The existing Search sentence case keeps its assertion.
- [ ] `npx tsc --noEmit` and the unit suite pass; no existing assertion changes.
- [ ] No INVARIANTS.md regressions

## Open questions

none
