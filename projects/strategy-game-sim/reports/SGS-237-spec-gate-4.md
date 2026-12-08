# SGS-237 spec-gate report 4

Read at origin/main. ticket-lint: 0 errors, 1 warning (criterion 46, docs text, reviewer-confirmed allowed).

## Notes

- Re-spec 1 closed the earlier gap: criterion 45 is now a rule (every spec that used the toggle markup or testids, each edit listed, run alone).
- A fresh search of origin/main for `set-member`, `set-member-picker`, `SetMemberPicker`, `memberButton` and `memberPicker` finds the same seven acceptance specs as Scope names, plus `set-member-picker.test.ts` and `docs/aoe4-build-order-ui.md` (lines about 389-398). The `set-member-1..3` hits are the New set form and are out of scope. `set-member-name`, `set-member-prefix` and `set-member-swatch` testids appear only in the picker and `aoe4-build-sets.spec.ts` (the `member labels` block), which Scope covers.
- Chore type is allowed by the PROJECT.md Decision on `(standalone chore)` items (Q138).
- Grounding holds: `RUN_LINE_STYLE` and `RUN_STROKE_DASH` are in `chart-rows.ts`; the CSS rules and `memberPicker` slot in `build-input.tsx` exist.
- Criterion 44's "existing share-of-viewport bound" is defined by the existing specs; the implementer should reuse that number.

## Verdict
verdict: READY
