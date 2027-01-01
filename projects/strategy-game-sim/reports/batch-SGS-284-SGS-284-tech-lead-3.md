# Tech-lead gate: batch SGS-284-SGS-284

Decision: no blockers and no untested hotspots. One draft PR opened.

## Opened PR

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/292 - base `main`, new, draft, head `6c0100a78391584ccd815f21a722d9b5fd3d1472`. The Vercel preview deployment on that head completed.

The owner's hold stands: PROJECT.md Decisions sets this PR's Auto-merge judgment to `fail` until the owner has checked the prebuilt builds on its preview. The PR body does not mention the hold and does not say it is lifted. The fact for the owner: no game number changed, so the prebuilt builds simulate exactly as on `main`.

### Merge risk
**low** - only guide exceptions, a summary file, docs and tests change; no page or route imports the guides, no critical code is touched, and a revert fully undoes it.

### Review focus
No hotspots: nothing that runs on the site changes, and tests pin the size of each exception and the unchanged gather and walk numbers.

## Reviewed

- Range `e73a9828ccbe31f5f2154f09c9885438bf96774a..6c0100a78391584ccd815f21a722d9b5fd3d1472`: 3 commits, 13 files, +387/-36. Hand-written and not test: +83/-14.
- I read the whole diff except `summary.json`, of which I read the content. I ran no tests; the unit result is the suite report's, the acceptance result the acceptance-test report's, and the fit check review 6's.
- Stack check: one member, based on current `origin/main`, holding only its own task. All commits are authored and committed as `choinickolas@gmail.com`. I added no commit.
- No diff under `rules/`, `builds/`, `search/`, `docs/api`, `pages`, `components`, `simulate.ts` or `production-floors.ts`.
- The guides are imported only by `scripts/guide-check.ts` and the guide library, so no page or API route reads the changed data.
- A1, A2 and A3 hold. No secrets, migration, new concurrency, or contract change.

## Non-blocking notes

- The PR title comes from the ticket and says "Correct the gather and walk numbers", but no number was corrected. The body's first sentence says so. Under squash merge the title may become the commit subject on `main`; the owner may want to reword it.
- The tests that check a fitted number's evidence and the calibration and holdout sums do not exist, as the ticket says for this outcome. A later ticket that fits a number has to add them; until then a well-formed but unsupported `guide fit` source would pass. The body states this for the evidence check.
- The acceptance suite is not fully green: 1771 passed, 11 failed. The acceptance-test report finds none caused by this branch: nine are already filed and two also fail at the merge base. Those two are now filed in BACKLOG.md too: `acceptance/fight-api-spec-surface.spec.ts:100` and `acceptance/aoe4-build-order-step-band.spec.ts:116`.
- GitHub rewrote the "Generated with" line at the end of the body, as the brief expected. I left it.

## Verdict
verdict: OPENED
pr: SGS-284 292 6c0100a78391584ccd815f21a722d9b5fd3d1472 new
