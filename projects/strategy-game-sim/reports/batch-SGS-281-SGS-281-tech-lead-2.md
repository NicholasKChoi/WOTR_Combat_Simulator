# Tech-lead report: batch SGS-281-SGS-281

## Decision

OPENED. No blockers and no untested hotspots. One draft PR opened; not merged, not un-drafted.

## PRs (bottom to top)

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/291 - base `main`, new, head `eaafe771dcc1377da40f61e90cd71770953eb8b6` (task SGS-281)

### Merge risk
**low** - guide data and two list entries, read by `guide-check` and tests; no page or route imports them and a revert fully undoes it.

### Review focus
No hotspots: the change is guide data plus two imports. The checkpoints of both guides are pinned by tests, and no engine or page code changes.

## Reviewed

- Range `c3ac2b181c7acb2c09a1f6a2d25a1c1f70a89cb7...eaafe771dcc1377da40f61e90cd71770953eb8b6` (3 commits, all authored and committed as the branch's existing author; none added by this gate).
- Files: `data/aoe4-build-order/guides/english-2tc.json`, `data/aoe4-build-order/guides/english-1tc-council-hall.json`, `lib/aoe4-build-order/guides/guides.ts`, `lib/aoe4-build-order/guides/guides.test.ts`, `acceptance/aoe4-english-guides.spec.ts`.
- LoC: +315/-1 in total, +169/-1 excluding tests.
- Invariants A1, A2, A3 hold: no engine or number change. No `criticalPaths` symbol touched.
- I did not re-fetch the published pages or rerun tests. The transcription check is review report 6 and the test run is suite report 1.

## Non-blocking notes

- `english-2tc.json` `choices` says the sheep villagers stand idle once the sheep run out (680 s in review 6), after the last checkpoint at 660 s. The number fit in the next ticket uses this calibration guide: faster food gathering could move the run-out before 660 s and change the late checkpoints.
- `english-2tc` is outside the default tolerance at 11:00 (53 against 50), so `npm run guide-check` exits 1 for it. The design expects an exception or a number correction later.
- Both `notExpressed` lists quote short fragments of guide text (for example "Men-at-arms in front, crossbows and longbows behind"). The milestone's safety section says guide text is not copied into the repo; these identify omitted steps and I did not treat them as a violation.

## Cleanup

Scratch `tech-lead-SGS-281-SGS-281` is removed after this report is written.

## Verdict
verdict: OPENED
pr: SGS-281 291 eaafe771dcc1377da40f61e90cd71770953eb8b6 new
