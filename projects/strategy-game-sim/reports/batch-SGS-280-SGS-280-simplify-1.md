# Simplify pass: SGS-280 batch

Member: `sgs-280-guide-format-and-comparison` (trim). No member is stacked on it, so nothing was rebased. No trim was skipped. Nothing was pushed.

simplify-proof: sgs-280-guide-format-and-comparison commit 1894782a42d336676189b62d3ac2e40882b1f8ed

## What ran

The `/simplify` skill ran as a single inline pass (it had no Agent tool, so not the four-agent fan-out).

## Applied

- `lib/aoe4-build-order/guides/compare.ts` (`compareGuide`): removed the `Math.max(min, ...)` lower clamp on `durationSeconds`. `at` is at least 0 and the 300 s margin is above the 60 s minimum, so it never applied.

## Skipped

- `kebabCase` in `guide-schema.ts` matches the unexported `ID` regex in `parse-text.ts`. Sharing it means changing a file outside the diff and importing the parser module into the guide schema.
- `circularityProblems` builds its own catalog with `civCatalog(result.civ)`: its `(guide, result)` signature is the one the ticket sets.
- `producedCounts` sums a whole series to read one sample for `villagers`: negligible cost.

## Checks

Run after the edit, before the commit: `vitest run lib/aoe4-build-order/guides` (119 passed), `tsc --noEmit` and `npm run lint:dup` (0 clones).

The commit was first made under the sandbox default email and then amended to `choinickolas@gmail.com`, as `REPO.md` requires for Vercel. No git config was changed.
