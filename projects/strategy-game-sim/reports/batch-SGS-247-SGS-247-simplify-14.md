# Simplify report: SGS-247 (sgs-247-search-template)

Loaded common.md, REPO.md styleSources (ARCHITECTURE.md, tsconfig.json) and LESSONS.md (one Playwright-only lesson, not touched by this diff). Invoked /simplify with the Skill tool; four review agents (reuse, simplification, efficiency, altitude) ran over `git diff origin/main...HEAD`.

simplify-proof: sgs-247-search-template commit 33fc13038ba49c4e6362fff68423f6067c848734

Branch tip: 33fc13038ba49c4e6362fff68423f6067c848734 (not pushed).

## Applied
- template.ts: removed `ParseState.names`, which duplicated the keys of `holeLines`; callers use `holeLines.has`.
- template.ts: dropped the `const { lineMap } = expanded` alias.
- template.test.ts: removed a redundant parse-and-assert in the 1TC test (the `template()` helper already throws on issues).
- template.test.ts: the `[0,0],[200,200]` repeat table became `it.each([0, 200])`.

## Skipped (behavior risk, wider scope, or taste)
- Reusing `Tokens` from parse-text.ts for `Args`, a shared `parseMinSec`, and `SPEND_CATEGORIES` in model.ts: change shared code outside the diff.
- Directive dispatch table, `fitIssues` restructure, DEFAULTS object, `currentBody` helper, `startPoint` export: larger refactors or new public API.
- Hot-path micro-optimizations (literal-line fast path, evaluate scratch stack, constant folding, hole Set): not measured; folding risks moving where errors surface.
- Test restructures (comparison table, second-line table, determinism tests): taste, or they weaken explicit rows.

## Checks
Unit tests only: `vitest run lib/aoe4-build-order/search lib/aoe4-build-order/parse-text` gave 3 files, 400 tests passed. `tsc --noEmit` was clean. No browser or end-to-end tests ran.
