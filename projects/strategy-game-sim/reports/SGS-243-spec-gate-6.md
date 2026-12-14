# SGS-243 spec gate (report 6)

Read at origin/main (fetched). Depends-on SGS-239, SGS-241, SGS-242 have no branch and are not integrated; the SGS-241 record shape (`dataPatch`, 2.9.0) is taken from its ticket as in report 4. ticket-lint: 0 errors, 1 warning (criterion 8, review-only). Judged under item 2: criterion 8 is about doc prose, which a reviewer may confirm, and `openapi.json` is covered by the contract-spec criterion 7, so the warning stands as accepted.

## Notes

- Both report 4 gaps are closed. Scope 2 now states the start rule. It matches `startProblems` (`lib/aoe4-build-order/schema.ts:505-509`: counts must sum to the catalog start total, and a rally is required when a start building produces villagers). It also matches `formatStart` (`lib/aoe4-build-order/parse-text.ts:341`), which prints every present ref, zero counts included. Scope 6 now fixes a 5 s route ceiling and a 5x scaling factor, and says to stop and report if either is exceeded.
- Item 15: the unverified assumption about Vercel's default duration is listed. At base there is no `maxDuration` export in `pages` or `lib`, and no Vercel config file at the repo root.
- Item 16 (high risk): each hotspot has a failing test. The bounds table is pinned (criterion 2). The step caps are pinned (criterion 1). `textChars` below the worst-case text fails (criterion 3). The byte cap below the worst-case record fails, and the byte-versus-character 413 is tested (criterion 4). The body limit stays above the byte cap, and both 413 forms are tested through the routes (criterion 5). Route time is bounded by a ceiling (criterion 6). A quadratic per-instant walk fails the 5x ratio (criterion 7).
- The timing criteria depend on host speed. The "fastest of several after warm-up" rule and the calibration sample (about 1.3x against the 5x limit) leave wide headroom, so I judge them stable enough.
- Carried from report 4: the criterion 7 contract spec must tell the step-cap sentence from the `1..200` range of `repeat` in the same description. It can key on the "-step cap" or "after repeats" wording. Left to the implementer. The body limit should keep a margin above the byte cap comparable to today's 128 kb against 64 kb.
- Items 1, 3 to 5, 8 to 14 and 17 are clean. Chore type is covered by the PROJECT.md decision for `(standalone chore)`. Risk `high` is right.

## Verdict
verdict: READY
