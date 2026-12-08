# SGS-237 spec-gate report 2

Read at origin/main. ticket-lint: 0 errors, 1 warning (criterion 46, review-only). The warning is on a doc criterion (text no test can run), so reviewer confirmation is allowed.

## Notes

- Grounding holds. `set-member-picker.tsx`, `chart-rows.ts` (`RUN_LINE_STYLE`, `RUN_STROKE_DASH`), `workbench.module.css` (`memberPicker`, `memberButton`, `memberPrefix`, `memberName`), `build-input.tsx` (`memberPicker` slot, right after the Build `runField`) and the docs paragraph all exist as described.
- A search of origin/main for the picker testids and `SetMemberPicker` finds only the seven specs named in Scope, plus `set-member-picker.test.ts` and `set-form*`, which uses the unrelated `set-member-1..3`. The Scope list is complete today.
- The Chore type is allowed by the PROJECT.md Decision on `(standalone chore)` items (owner 2026-11-18, Q138). The owner request is the BACKLOG source.
- The only docs made untrue are the picker sentences in `docs/aoe4-build-order-ui.md` around lines 389-398, and Scope lists them. Lines 12 and 381 stay true. No other README or doc mentions the picker.
- Criterion 44's "existing share-of-viewport bound" is defined by the existing specs (`aoe4-build-sets.spec.ts` around lines 386 and 909). The implementer should reuse that number and not invent one.

## Spec gaps

- Acceptance criteria 45 - "the seven specs named in Scope pass" is a closed list of files that goes stale, and Scope itself says to search `acceptance/` for the rest; an implementer would run only those seven, or read the list as the whole set. Fix: rewrite the criterion as a rule, so that every acceptance spec that used the toggle-button markup or testids is edited and passes run alone, and the implementer lists each spec edited; the seven names stay in Scope as examples. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
