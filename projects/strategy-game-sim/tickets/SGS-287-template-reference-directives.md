# SGS-287: Parse the reference, grid, tolerance, protect and `score gain` template directives

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: none
- **LOC estimate**: 170 (`search/template.ts` directive readers, reference check, `gridTimes`, `referenceBuildId`; a guard in `search/score.ts`; `search/test-helpers.ts` pass-through; business logic only, tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: design/M22.md (Template directives, Types, Behavior rules "parse reference" and "grid"); criteria M22.1, M22.3, M22.4

## Context

A search template cannot yet name a reference build. This ticket makes `parseSearchTemplate` read and check `#search reference`, `grid`, `tolerance`, `protect` and `score gain`, and gives later tickets the parsed `SearchReference`, `gridTimes` and `referenceBuildId`. Nothing searches or scores against the reference here. A template without reference lines must parse, search and score exactly as today.

## Scope

All paths are under `lib/aoe4-build-order/search/` unless given in full.

- `template.ts`
  - Types, as the design's Types block:
    - `ScoreCategory = SpendCategory | 'gain'`, and `ScoreSpec.category: ScoreCategory`. `times` is `[]` for `gain`.
    - `SearchReference` and `ParseOptions`.
    - `SearchTemplate.reference: SearchReference | null`.
    - `TemplateIssue.code` gains `'reference'`.
  - `parseSearchTemplate(text, data, options?)`. `readSearchDirectives` is unchanged; read a directive's word and its `args`.
  - Directives, as the design's Template directives table:
    - `reference none | current | build <id> | line <paste line>`.
    - `grid <N>s`.
    - `tolerance <N> resources <S>s`.
    - `protect from <m:ss> to <m:ss>`.
    - `score gain`.
    - `score <category> at ...` stays as today; `score gain` takes no `at` or other argument, and `gain` is not accepted with an `at` list.
  - Repetition rules:
    - `reference line` repeats. Its value is the text after `line`, keeping inner spacing; an empty value is a blank line.
    - `grid`, `tolerance`, `protect` join the single directives, so a second line is the existing "second '#search ...' line" `directive` issue.
    - A second `current`/`build`/`none`, or `line` mixed with them, is a `directive` issue on the later line.
  - No-reference rule: no reference line, or `reference none`, gives `reference: null`. `grid`, `tolerance`, `protect` and `score gain` are then `directive` issues ("needs a #search reference"), at their own line.
  - Range checks:
    - `grid`: a multiple of 5 from 5 to 600, and at most the duration.
    - `tolerance`: integers ≥ 0.
    - `protect`: from < to ≤ duration, and the window holds at least one grid time.
    - Each range issue is a `directive` issue on its own line, and must not depend on the order of the `duration` or `grid` lines in the file (the duration and grid are known only after the whole text is read, as `fitIssues` does for score times).
    - Defaults: grid 10 s, tolerance 0 resources 0 s, protect covering every grid time.
  - Reference text by source:
    - `lines`: the `line` values joined by `\n` in file order. `SearchReference.line` is the first reference directive's line.
    - `current` or `build`: `options.referenceText` when given (not `undefined`). When missing, a `reference` issue on that directive's line: "the current build was not supplied" for `current`, "reference build <id> was not loaded" for `build`.
    - A `build` id that is neither 22 characters (named build) nor 11 characters (saved link) is a `reference` issue.
    - `referenceText` with no `current`/`build` line is ignored.
  - Reference text check: when the template has no other issue, beside the start-point paste check, and with all issues sorted by line:
    - Run the text through `textToBuildOrder` with the catalog of `data`. Each paste issue becomes one `reference` issue at `SearchReference.line`, message `reference: line <k>: <paste message>` (k = the line in the reference text; when the paste issue has no line, the message omits `line <k>: `).
    - A reference whose `textCiv` differs from the template civ is one `reference` issue `reference civ "<x>" does not match the template civ "<y>"`, and the paste check is not run on that text (the catalog rejects another civ's `civ:` line, so it would only restate the mismatch).
  - `referenceBuildId(text)`: the id of the first `#search reference build <id>` line read from the directive lines, else `null`. It is read without a full parse and returns the id as written.
  - `gridTimes(reference, durationSeconds)`: N, 2N, ... up to the largest multiple of N at or below the duration.
- `score.ts`: a narrow guard for `ScoreCategory`. A `gain` score spec gives `spendTerms` `[]` and reads no `result.spent` series, so the module typechecks. The gain term is not added to the score here; the score is `-floatPenalty` for a `gain` spec until the reference scoring ticket lands.
- `test-helpers.ts`: `templateOf(text, options?)` and `templateIssues(text, options?)` pass `options` through to `parseSearchTemplate`.
- Tests:
  - New cases in `template.test.ts`, table style like the existing `it.each` blocks.
  - One case for the guard in a new test file of its own, not the existing score test file (SGS-286 edits that one to add a result field).
  - A test that pins a whole parsed template (for example `template.test.ts` "fills every field the template does not set with the design default") gets `reference: null`. Every other existing test keeps its assertions.
- Callers that compile unchanged (`cli-run.ts`, `search-worker-handler.ts`, `template-form.ts`, `search-table-model.ts`, `cli-format.ts`): `category` widens to `ScoreCategory`. They use it only as text or after `isSpendCategory`, so no edit is expected. `SearchForm.category` stays `SpendCategory` here; the form ticket widens it.

**Out of scope:** scoring or rejecting against the reference, `reference.ts`, optimizer changes, `behind`, the gain term itself; CLI loading of a `build` reference and its output; form, worker and page changes; docs (`docs/aoe4-build-order-search.md`, `data/aoe4-build-order/README.md`), which the docs ticket updates; the sample template file.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A template with no reference line, and one with `#search reference none`, parses to `reference: null`. Every existing template test keeps its assertions except the added `reference: null` in whole-template pins.
- [ ] `reference line` lines form the text in file order, and an empty value is a blank line. `reference current` and `reference build <id>` take `options.referenceText`, and `referenceText` with no such line is ignored. A parsed `SearchReference` carries source, id (the build id for `build`, else null), text, the first reference directive's line, grid, tolerance and protect.
- [ ] The defaults (grid 10 s, tolerance 0 resources 0 s, a protect window holding every grid time) apply when the lines are absent. The written values parse, in any order relative to `duration`.
- [ ] A test fails if any of these is accepted or accepted on the wrong line, each a `directive` issue on its own line:
  - a second `grid`, `tolerance` or `protect` line;
  - a second `current`/`build`/`none` line, or `line` mixed with them (issue on the later line);
  - `grid` not a multiple of 5, 0, above 600, or above the duration;
  - a negative or non-integer tolerance;
  - `protect` with from ≥ to, to past the duration, or no grid time inside.
- [ ] `grid`, `tolerance`, `protect` and `score gain` each give a `directive` issue when the template has no reference or `reference none`, and parse with one.
- [ ] `#search score gain` parses to category `gain` with `times: []`, keeps the float settings, and is a `directive` issue with an `at` list or any extra token. `scoreSearchResult` on a `gain` template returns `spendTerms: []` without throwing, and `score` ≠ null for an accepted candidate; the base cannot parse the template. Existing spend categories behave as at the base.
- [ ] `current` or `build` without `referenceText` gives a `reference` issue on that directive's line whose message names what is missing. A `build` id matching neither id length gives a `reference` issue.
- [ ] A reference text that `textToBuildOrder` rejects gives one `reference` issue per paste issue, all at the reference's first line, each message starting `reference: line <k>:` with k the line in the reference text. A reference text of another civ gives the single civ-mismatch `reference` issue.
- [ ] The reference text is checked only when the template has no other issue, and its issues sort by line with the start-point paste issues. A test fails if a template with a bad `budget` also reports a reference text issue.
- [ ] `referenceBuildId` returns the id of the first `reference build` line (even an id of the wrong length), and `null` for no such line, `current`, `line`, `none`, or a `build` line with no id. `gridTimes` returns N, 2N, ... up to the largest multiple of N at or below the duration (a duration that is not a multiple of N stops below it; duration 1200 at N 10 gives 120 times).
- [ ] `templateOf` and `templateIssues` accept `options` and pass `referenceText` through.
- [ ] No INVARIANTS.md regressions

## Open questions

none
