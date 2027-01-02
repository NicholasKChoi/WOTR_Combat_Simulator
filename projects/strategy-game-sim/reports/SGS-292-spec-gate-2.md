# SGS-292 spec-gate report 2

`ticket-lint.py --graph --spec` printed no errors or warnings. Files were read at `origin/main`. The Depends-on tickets (SGS-291, SGS-290, and through them SGS-289 and SGS-288) are not integrated, so their ticket files and `design/M22.md` stood in for their end states.

Checked:
- **Grounded scope.** At the base, `search-panel.tsx`, `search-table-model.ts` (`rowOf`, `searchTableModel`, `REJECTION_NAMES`), `search-table-model.test.ts`, `search-panel.test.ts`, `acceptance/aoe4-page-search.spec.ts` and `recharts` 3.10.1 all exist. `search-curves.tsx` and `acceptance/aoe4-search-reference.spec.ts` are marked new. `openPage`, `showView`, `gatedTest` and `createNamedFixture` exist in `acceptance/helpers.ts`.
- **Contracts.**
  - `SearchProgress.reference`, `.leastBehind` and `BestRow.curves` match the design's protocol section.
  - `BuildCurves` has `times`, `military` and `villagersAlive`, which is what `curveChartData` needs.
  - `SearchCandidate.index` exists, so selecting by candidate index is possible.
  - The test ids and the behavior rules match the design's "page view" rows.
  - SGS-288 does add an exported behind-text helper that returns `ahead` for no shortfall. The ticket deliberately does not name it.
- **Existing tests.** `aoe4-page-search.spec.ts` is the only acceptance spec that uses the Search panel, and the ticket names it. The unit tests that build `SearchProgress` and view-props literals are covered by Scope's rule.
- **Risk.** No `criticalPaths` symbol is touched, so `standard` holds.
- **Docs.** No doc becomes false before the M22 docs ticket, SGS-293, which depends on this one.
- **Other items.** Open questions are none. The diagram is present. There is no input validation, rule exception or throwaway overlap. The assumptions about recharts and Chromium are listed.

## Notes
- The Scope and a criterion say "a saved build created through `createNamedBuild`". No helper has that name. `createNamedBuild` is only the API `operationId`, and the helper is `createNamedFixture`. Use the helper's name.
- The criterion "each runs to a stop ... and the chart shows that reference" has no stated observable for which reference is plotted. A useful check is that the reference line's path differs between the `current` and `build` sources, or that the reference line's values match the saved build.
- The Scope bullet on the behind-text helper depends on SGS-288's export name, which the ticket does not pin. The implementer reads it from SGS-288's tip, so this is fine.

## Verdict
verdict: READY
