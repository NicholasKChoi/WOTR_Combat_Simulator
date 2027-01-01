# Tech-lead report: batch SGS-282-SGS-282

## Decision

No blockers and no untested hotspots. Opened one draft PR. It was not merged or un-drafted.

## PRs (bottom to top)

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/290 - base `main`, new, pushed head `a93f50c809f1239c868a9093c37f55b6d52d3296`, draft, reported mergeable by GitHub. Title: "feat: Add the Abbasid Eco Wing 2TC and 3-4 TC guides".

## Merge risk
**low** - two data files and two list entries; a revert fully undoes it, no API, schema, CLI or UI change, and no simulation code is touched.

## Review focus
No hotspots: the change is guide data, read by the tests and the guide-check command and not by the app. Tests pin each guide's page facts and checkpoints, that every checkpoint is reached, and that every step starts apart from the 3-4 TC page's closing line.

## Reviewed

- Range `8c3cc32..a93f50c` (two commits, authored and committed as `choinickolas@gmail.com`), 4 files, +275/-1: two guide JSON files (+194), `guides.ts` (+3/-1), `guides.test.ts` (+78). No commit was added.
- `origin/main` is at `6a4c47e`. It changes none of the four files. I did not rerun tests on the combination; `SGS-282-acceptance-test-9.md` records 161 guide unit tests and 17 guide-check CLI tests passing there.

## Notes (non-blocking)

- `guide-check` exits 1 on today's numbers because some checkpoints are outside the default tolerance (values per the acceptance-test and review reports, listed in the PR body). The ticket allows this, and no PR check runs the command.
- The M21 safety section says guide text is not copied into the repo. `abbasid-3-4-tc.json` `choices` quotes a few words of the page ("a house every 10 pop", "food, wood, gold in turn", "up to 100") to say which line each change follows. I did not treat this as a breach.
- The 3-4 TC farm counts (37 and 19) are sized to today's numbers. A later number correction that leaves fewer villagers on sheep would fail the every-step-starts test and name the copy.
- GitHub rewrote the attribution lines at the end of the PR body (the known behavior).

## Verdict
verdict: OPENED
pr: SGS-282 290 a93f50c809f1239c868a9093c37f55b6d52d3296 new
