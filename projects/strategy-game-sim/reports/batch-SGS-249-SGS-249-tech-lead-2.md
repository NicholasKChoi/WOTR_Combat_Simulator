# Tech-lead gate: batch SGS-249-SGS-249

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/257 - base `main`, new, head 29976ab9a9d137d6348aa017d7ad7fbdd29c2e6b

### Merge risk
**medium** - adds a new CLI surface and a devDependency (`tsx`, with a large lockfile change); no `criticalPaths` symbol changes and a revert undoes it.

### Review focus
- `lib/aoe4-build-order/search/cli-format.ts:179-193` - the save call decides success from status 201 plus the create-response keys; a looser check would print an edit secret that does not exist or exit 0 after a failed save - check that every non-201 or malformed body reaches the failure branch - pinned by `cli-run.test.ts`: exits 4 after the summary for %s (lines 347-355; rows for 200, 400, 413, 429, 503, 201 without editSecret, rejected fetch)

## Reviewed
`origin/main...sgs-249-build-search-cli` (8 commits, 13 files, +1811/-5; business logic about +302/-4 excluding tests, docs, lockfile, acceptance). Read: cli-format.ts, cli-run.ts, scripts/build-search.ts, template.ts, package.json, ARCHITECTURE.md; acceptance spec save tests run against the local site (`baseURL`), not the live one.

Invariants: A1 (no game numbers, save cap imported), A3 (no clock or randomness in the runner), S3 (budget capped 1..20000 through the shared limits) hold. No open questions answered unilaterally (PROJECT.md: none). No contract change to the named-builds route.

## Non-blocking notes
- `scripts/build-search.ts` exits via `process.exit` right after `stdout.write`; fine for files and pipes on Linux, could truncate on some platforms with very large output.
- A default `--save` name uses the template path's last segment split on `/` only (Windows paths keep the directory part).
- Live-save acceptance against the production site is the owner's check (Preview check in the PR body).

## Verdict
verdict: OPENED
pr: SGS-249 257 29976ab9a9d137d6348aa017d7ad7fbdd29c2e6b new
