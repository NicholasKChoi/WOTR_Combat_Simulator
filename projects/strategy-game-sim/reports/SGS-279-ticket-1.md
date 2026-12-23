# SGS-279 ticket report 1

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-279-search-line-marks.md`

## Summary

"Mark the template-driven lines of a build applied from Search". Feature, M20, component aoe4-build-order, standard risk, about 220 lines of business logic. Depends on SGS-275 (it uses `holeUses`). Read at `origin/main` d758cfe, with SGS-275's Scope as the end state.

Scope covers:
- New `search/search-marks.ts` with `SearchLineMark` and `searchLineMarks`.
- `best[i].lineMap` in the worker protocol and handler.
- `SearchRunTemplate` gaining `body` and `formLines`.
- `onApply` and `onAddToSet` gaining a `marks` argument.
- The page's `searchMarks` state and its show and clear rules from plan Q14.
- The `BuildTextEditor` `searchMarks` prop.
- Doc fixes: the UI doc's Apply and Add to set paragraphs, and line 20 on the annotation column.
- A new README bullet.

Criteria cover:
- A `searchLineMarks` table.
- Agreement with `holeUses`.
- The handler posting `lineMap`.
- The run template fields.
- Marks computed from the kept run, not the live form.
- The show and clear rules.
- Two Playwright cases (Apply; Add to set append path).
- No-marks rendering unchanged.
- Docs.

Diagram: one Mermaid flowchart (worker, panel, page, editor).

No Docs line (Feature). No `## Proposed docs item`.

## Decisions to check

- The annotation column is a fixed 4.7ch with hidden overflow, so it cannot hold `NAME=value (values)` inline. Scope puts a short marker in the column and the full text in the existing `AnnotationPopover`, shown on hover or caret line like step annotations. The design says only "in the annotation column", so spec-gate may want to confirm this reading. Marker, testid and CSS are left to the implementer.
- The Q14 clear rule has a trap. Add to set marks are keyed to a build that is not yet selected, and Apply's own `editText` writes the marked text. Scope and criteria state both so the clear must not fire on them.
- The mark computation uses `holeUses(body)` from SGS-275 plus a scan of the `#if`/`#repeat`/`#end` lines for enclosing blocks, so no second grammar exists.

## Overlaps and lint

`ticket-lint.py --graph --spec` gives no errors. Warnings:
- `sibling-overlap` with SGS-276, SGS-277, SGS-273 and SGS-274. The shared files are `search-panel.tsx`, `search-run.ts`, `search-worker-handler.ts`, `worker-protocol.ts`, `search-test-helpers.ts`, the UI doc, `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md` and the page file. I did not add Depends on beyond SGS-275, as the launch said (plan: separate fields and sub-components, conflicts are mechanical).
  - SGS-276 is the closest overlap: it adds `holeScores` to the same `SearchProgress`, the handler `snapshot()` and `EMPTY_PROGRESS`. This ticket adds `lineMap` to each `best` row, which is a different field.
  - I never opened SGS-273 and SGS-274.
  - For SGS-277, I did not check whether `search-panel.tsx` and the docs overlap beyond the file names.
- `review-only` on the docs criterion. It is a doc criterion on text no test can run, so the review-checked form stands.

No self-check of spec-gate items was done, since this is a standard ticket and spec-gate runs it. `On merge` adds the CONTEXT.md Key surfaces line for `SearchLineMark` and `searchLineMarks`. Open questions: none. No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-279-search-line-marks.md
risk: standard
questions: 0
