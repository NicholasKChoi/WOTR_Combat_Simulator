# SGS-261 ticket (12), re-spec 2

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md`

Folded in owner answer Q189 (option C), from `reports/SGS-261-review-11.md`.

- Scope, Run bar: the Civ select stays full size, with the same text size and height as the Build select. It carries no `form-select-sm`, no inline style and no shrinking CSS. The bar may wrap to a second row. The implementer removes the shrinking class and style that the branch carries in `civ-select.tsx`.
- Scope, "Acceptance specs that measure the run bar": rewritten. A spec that still passes stays unchanged. A spec that fails only because the bar is taller is re-baselined: setup and numbers change, never the asserted property, and no spec is deleted or skipped.
- Known failing spec: `aoe4-split-scroll.spec.ts` "hovering the last step annotation shades a chart that is on screen". The bar is 214.9 px at the base and 275.4 px with the full-size field. The re-baseline keeps the assertion and makes a chart visible first.
- The other run-bar specs are named as examples, each re-baselined only if it fails.
- Acceptance criteria: the old "passes unchanged, no spec edited" criterion is replaced by two (respec 2). One is a full-size select proven in `acceptance/aoe4-civ-select.spec.ts`. The other is the run-bar specs passing, with re-baselined ones listed in the implementer report. The superseded Rework 2 fix item is marked.
- Open questions were already `none`. A Re-spec 2 section was added; no notes sections.
- Branch work that stands: all except the inline size styling in `civ-select.tsx`.
- Lint: `ticket-lint.py --graph --spec` printed nothing (clean). Risk is standard, so there is no self-check list.
- Type and overlap: no change.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md
risk: standard
questions: 0
