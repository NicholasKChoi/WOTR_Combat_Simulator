# SGS-246 ticket report 1

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-246-skip-after-step-marker.md`

## Summary

"Add the `skip after Ns` step marker": Feature, M16, aoe4-build-order, Risk high (criticalPaths `offerSteps` and `nextWake`; a new bound; the paste-text cap), about 170 lines of business logic, Depends on none, On merge none. It covers M16.3 and the skip part of M16.7. The ticket adds:

- the `common.skipAfterSeconds` field and `SIM_INPUT_BOUNDS.skipAfterSeconds` (1..3600);
- the paste suffix, parsed and formatted;
- the engine skip, with its wake time, reserve release and wait accounting;
- the `skipped` status, `skippedAt` and the `step-skipped` warning;
- the annotation, combined-copy and step-table changes;
- OpenAPI 2.11.0;
- the docs and comments the change makes untrue, and the tests that pin whole sets.

Explored at origin/main 27aa0bb. A scratch checkout was used to measure the worst-case build, then removed. The `remove` call succeeded.

## Findings the design did not state, folded into Scope

1. **Starting wins versus the two offer passes.** `runInstant` calls `offerSteps` twice, with `applyDueEvents` and a house pass between them. A skip decided in the first pass would pre-empt a start that an event due at exactly `armedAt + N` makes possible only in the second pass. That breaks the design rule "starting wins over skipping". Scope 4 decides the skip only in the last offer pass, and a criterion requires a test that fails otherwise. This refines the design's "when `offerSteps` offers the cursor step"; the designer may want to confirm.
2. **The paste-text cap.** The worst-case build helper (`worstCaseBuild`) measures 96137 of 100000 `textChars` at base, 96 characters per line over 1000 steps. Any skip suffix of at least 14 characters pushes the worst case past the cap. Saving round-trips through paste text, so a valid build would be refused. The design does not mention this. Scope 8 follows the SGS-243 precedent: the helper carries the field, `textChars` rises by rule until the worst case fits, and `SAVED_BUILD_MAX_BYTES` rises only if needed (the record is 181868 of 262144 at base, so likely not). No constant is invented. This is a bound change touching S3, so it is part of why Risk is high. The designer may prefer another way, such as a smaller worst case.
3. **Plan answers 3 to 7 folded in as the plan stated them, because the design does not.** These are wait accounting, the warning tie rank and message, combined copies (a skipped copy counts as done), `changeAction` keeping the field, and the OpenAPI shape and 2.11.0 version. Combined-copy tie handling follows the existing `reduce`, so the earlier copy wins on equal rank. One addition of mine, from the design's "no warning style": `annotationToneClass` gives a skipped step no warning style even after a wait of 60 s or longer, which would otherwise trigger `longWait`.
4. **`textChars` row in `schema.test.ts`.** The "keeps the request bounds" test pins the whole bound table, so it needs a `skipAfterSeconds` row and follows `textChars`. The contract spec's `Record<keyof typeof SIM_INPUT_BOUNDS, ...>` and `Record<keyof StepTiming, true>` also pin sets.

## Lint

`ticket-lint.py --graph --spec` exit 0 with three warnings:

- `sibling-overlap` with SGS-247 on `model.ts` and `schema.ts`. SGS-247's Scope only imports `SpendCategory`, types, `SIM_INPUT_BOUNDS` and `buildOrderCatalog` from them and edits neither file, so there is no dependency. SGS-247 and this ticket both edit `lib/aoe4-build-order/README.md`, in different sections (module map versus the event loop), and `hubFiles` is empty.
- `review-only` on the docs criterion. It covers text no test can run (docs and comments), so the review-checked form stands.

## Overlap with other tickets

None that is deleted or replaced by another ticket. SGS-247 (B) is a `draft` sibling and does not depend on this ticket.

## Open questions

none

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-246-skip-after-step-marker.md
risk: high
questions: 0
