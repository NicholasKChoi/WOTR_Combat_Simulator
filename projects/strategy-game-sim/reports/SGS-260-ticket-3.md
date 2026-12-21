# SGS-260 ticket, re-spec 1

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-260-civ-paste-line.md`

## Summary

SGS-260 "Add the `civ:` paste line, and pick search data by the template's civ" (Feature, M18, component aoe4-build-order, risk high, about 200 business-logic lines, Depends on SGS-258). I re-specced it against the three spec gaps in `reports/SGS-260-spec-gate-2.md`, reading the code at `origin/main` e418e0a. The criteria cover:
- the civ line's parse, its issues and its placement;
- `textCiv` agreeing with the parser;
- the formatter emitting the line for non-English orders only, with English output unchanged for the shipped builds and templates;
- the round trip;
- the `unknown civ` line mapping in `textToBuildOrder`;
- the template mismatch issue;
- the runners loading data by the template's civ;
- the docs.

No diagram: one component, outside the core control loop. Re-spec history: `## Re-spec 1 - 2026-12-20`. Changed criteria are tagged `(respec 1)`.

## Findings folded in

- **Gap 1 [mechanical], template English-unchanged proof.** I deleted the report-hash clause from the formatter criterion and replaced it with a test. For each shipped `data/aoe4-build-order/search/*.search.txt` (the test first asserts at least one exists), the start-point expansion must parse with civ `english` and no `lines.civ`, and `formatBuildOrderText` of the parsed order must have no `civ:` line. The shipped-build equality test stays.
- **Gap 2 (untagged), placement rule.** I re-explored `parseBuildOrderText` (it sets `sawStep` only on a parsed step and `sawStart` even on a failed start line) and `template.ts` (`readLine`, `textParts`, `pasteIssues`, `writeNodes`). Root cause: the ticket said "after the start line or a step" without saying whether the line had to parse, and it left open which civ wins when the first civ line is invalid. Scope now classifies every line lexically, from its tokens alone:
  - *skipped*: blank, or a first token starting with `#`;
  - *civ line*: first token exactly `civ:`;
  - *content line*: anything else, parsed or not.

  The parser and `textCiv` share this classification. Only the first civ line can set the civ. Each civ line gets one issue, checked in this order: duplicate, then placement, then form, then id. The base `start`/step checks keep their behavior. The template mismatch issue sits on the first `civ:` line, else line 1. The parse and `textCiv` criteria gained table rows for:
  - a line that fails syntax before a civ line;
  - a valid second civ line after an invalid first;
  - an extra token;
  - a `{...}` hole step line in raw template text.

  The template criterion gained a `civ: french` row against Abbasid data. I checked that a template text line always expands to a non-blank line (a hole yields a number), so the lexical rule cannot disagree with an expansion except through skipped blocks, which Scope covers.
- **Gap 3 [mechanical], formatter doc comment.** Scope now names the real comment ("Formats a BuildOrder as paste text, one line per step. Total: never throws. ...") and says what it must add. The test named "drops civ, name and source" keeps its name.
- **Non-blocking notes taken:**
  - The skipped-`#if` criterion now names Abbasid data.
  - Scope and the search-doc criterion now cover the hole-dependent `#if` edge: grid points that skip the civ line become rejected candidates.
- **Notes not folded in:** the `deps` key name stays the implementer's choice, as the gate said. The `--save` note needs no change to the work: the CLI test fakes `fetch`, and an Abbasid `--save` works once SGS-259 lands.

## Lint

`ticket-lint.py --graph --spec` printed no errors. These warnings stand:
- **Five `sibling-overlap` with SGS-259** (`docs/aoe4-build-order-format.md`, `lib/aoe4-build-order/README.md`, `model.ts`, `test-helpers.ts`, `origin/main`). Neither ticket depends on the other. They can run in parallel: the gate confirmed the sections do not overlap. SGS-259 leaves the paste sections and the `civ` = `english` sentence to this ticket, and this ticket leaves the diagram and route text to SGS-259. In `model.ts`, this ticket edits `BuildOrderLines` and SGS-259 edits `TechSupport` and the issue codes. This ticket only imports from `test-helpers.ts` and does not edit it. `origin/main` is a ref the lint read as a path. Expect a mechanical rebase on the two shared docs. SGS-259 was not written in this pass, so the sibling Depends-on rule does not apply.
- **Two `code-search`** on the parse criterion (`#search` lines) and the formatter criterion (`*.search.txt`). Both are false positives: the lint matched the word "search" inside those names, and neither criterion searches code. Each is proven by a unit test.

Searches for this re-spec found nothing else to fold in:
- No test pastes text with a `civ:` line; only `schema.test.ts` pins the JSON `civ: unknown civ "french"` issue, and it is unaffected.
- The quoted comment and test name match the base.
- Neither shipped template has a `civ:` line.

## Open questions

none

## Overlap

Only the SGS-259 file overlap above. No other ticket deletes or replaces code this ticket changes.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-260-civ-paste-line.md
risk: high
questions: 0
