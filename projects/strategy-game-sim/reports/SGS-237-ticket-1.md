# SGS-237 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-237-set-member-dropdown.md`

Summary: "Replace the build-set member toggle row with a dropdown", component aoe4-build-order, about 70 business-logic lines, no dependencies, Risk standard (A1-A3 paths match; no behavior of theirs changes). `SetMemberPicker` becomes a controlled native select (`set-member-picker`) with option testid `set-member` and `data-position`. Option text is `<position>. <cue> <name>`. The cue is text, differs per `RUN_LINE_STYLE`, and comes from one pure label function in `chart-rows.ts`. `chart-rows.ts` is where the acceptance specs already import from, and the `.tsx` pulls in CSS. `switchMember`, the discard confirm, `?s=<id>` and the slot after the Build select are unchanged. Scope also covers: removing the picker CSS rules, rewriting `set-member-picker.test.ts`, shared picker helpers in `acceptance/helpers.ts` used by the seven specs found, replacing the button-layout `member labels` block in `aoe4-build-sets.spec.ts` with fit checks for the select, and updating the picker paragraph in `docs/aoe4-build-order-ui.md`.

Type: launch Chore, written Chore. The UI control changes, but the PROJECT.md Decision (owner 2026-11-18, Q138) keeps a `(standalone chore)` item a Chore when it changes visible UI.

Diagrams: none (single-component).

Open questions: none. Choices I made that the owner did not specify: a visible "Set member" label on the select, to align with the Build and Duration fields, and the select's `title` holding the active member's full label.

Overlap: none (no sibling tickets). `design/M14.md` still describes the buttons. It is left as history and listed out of scope.

Lint: `ticket-lint.py --graph --spec` reports no errors. One warning stands, `review-only` on the docs criterion, which is text no test can run.

Self-check items 1-15, 17: not run; Risk is standard, so spec-gate runs them.

No scratch checkout was created.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-237-set-member-dropdown.md
risk: standard
questions: 0
