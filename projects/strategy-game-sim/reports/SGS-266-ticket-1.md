# SGS-266 ticket report (ticket-1)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md

## Summary

"Researching a House of Wisdom wing advances the age, and the `unmodeled-age-up` rejection is removed". Feature, M19, component aoe4-build-order, risk high, about 120 lines of business logic, no dependencies, On merge `none`, Open questions none.

Scope covers:
- `isAgeUpTech` in `effects.ts`.
- Removal of the `unmodeled-age-up` code from `model.ts`, `schema.ts` and `classifyTechnology`.
- The new `age-up.ts` with `advanceAge(state, ctx)`, with no `source` argument (Q1). `ages` moves onto `EngineState` (Q2).
- `completeConstruction` and research `complete` both call `advanceAge`.
- `nextLandmark` in `wait-detail.ts` names a wing in research, earliest completion first, ties by `baseId` (Q3).
- `catalog.ageUpTechs`.
- `stepKind(step, landmarks, ageUpTechs)` and `AnnotationInput.ageUpTechs`, passed by the page.
- Wing research notes (Q5).
- OpenAPI 2.13.0, owned here (Q4): enum and description changes, an Abbasid wing example, and the four version-pinning specs.
- The inverted M18 age-up tests, as a rule with examples.
- The docs sites that become untrue.

Criteria cover:
- `isAgeUpTech` and the catalog.
- Classification.
- Age advance at the completion instant, and the last-age case.
- Two wings in one age, and the same wing twice.
- The age wait text `Feudal Age (Economic Wing)` and the landmark-or-tech tie rule.
- `stepKind`.
- Notes.
- The English pin.
- OpenAPI.
- The real route.
- Docs.

## Diagrams

One Mermaid flowchart, grouped read, act and record, for the shared age-advance path. The ticket changes a core control loop. It does not cross components.

## Choices and findings the manager should know

- **Module cycle and the export pin.** `research.ts` cannot import `simulate.ts` at runtime. `simulate.test.ts` pins `simulate.ts` to 16 exports. So Scope requires one shared context builder in a module both can import, or `advanceAge` building the context itself. The implementer picks one and records it.
- **`wait-detail.ts` imports.** `wait-detail.test.ts` pins the file's value imports to `model`, `engine-common` and `landmarks`. Scope says `wait-detail.ts` takes `isAgeUpTech` from `effects.ts`, which holds only type imports and so stays browser-safe. The ticket therefore edits that import-allowlist test and the `stateOf` helper (which needs `instances`). The ARCHITECTURE.md and `lib/aoe4-build-order/README.md` import notes are updated to match.
- **Plan wording vs the code.**
  - The plan names a "rejected-tech enum" in OpenAPI. There is none: `RejectedTech` is catalog-only. The ticket says so.
  - ARCHITECTURE.md has no engine module row, so only the wait-wording row is edited.
  - The `lib/aoe4-build-order/README.md` event-loop section names no age advance, so it stays. The ticket adds an `age-up.ts` bullet.
- **English pin.** A cross-commit equality cannot run as an in-repo test. The criterion is that pre-existing English assertions are unchanged, plus an implementer-report record of base and head deep-equality per shipped English build.
- **OpenAPI example.** The `200` example for the wing request is generated from a real run, not hand-written. The documented-api spec posts the request and compares the body to the example.
- **Lint.** `ticket-lint.py --graph --spec` reports no errors. One warning stands: `review-only`, on the docs criterion. Its subject is doc text that no test can run, so it is review-checked by design.

## Overlap with open tickets

None. Other M19 tickets (B to F) edit OpenAPI and the docs, but at separate keys and paragraphs, and depend on A for the version (plan Q4).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md
risk: high
questions: 0
