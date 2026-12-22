# Suite report: batch SGS-266 (branch sgs-266-wing-age-up)

## Run

- Scratch checkout: `suite-SGS-266-SGS-266` at `ff9a156d817939c3103c8f7c1c6bb11ee622a7ad` (top branch `sgs-266-wing-age-up`). `checkout.sh scratch` created it without error.
- Setup and command, one `run.sh` call: `bash link-node-modules.sh . && npm run acceptance:setup && npm test`. `commands.acceptanceSetup` is set, so it ran first. `commands.codegen` is empty and was not run.
- `commands.unit` is `npm test` (Vitest, `vitest run`). This is the full command, not a subset.
- Log: `/tmp/claude-1000/suite-SGS-266-SGS-266/unit.log`.
- Summary: `Test Files  136 passed | 1 skipped (137)`, `Tests  4458 passed | 2 skipped (4460)`, duration 68.74s.
- `git status --porcelain` after the run: empty (clean tree).
- HEAD of the scratch checkout: `ff9a156d817939c3103c8f7c1c6bb11ee622a7ad`.

## Skipped tests

Both skips are in `lib/aoe4-build-order/blob-build-store.live.test.ts`:

- `Blob store against a real store > records the error put raises for ifMatch on a missing key`
- `Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`

Cause: the tests need `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store), which the factory cannot provide. REPO.md `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01, Q161). This is a permitted, stated skip, so the verdict stays PASS.

## Environment

- Runtime: Node `v24.22.2` through `run.sh` (`shellSetup` loaded). `package.json` `engines.node` is `24.x`, which matches. No mismatch.

## Result

PASS. No failures. Two permitted skips, listed above.

## Verdict

verdict: PASS
sha: ff9a156d817939c3103c8f7c1c6bb11ee622a7ad
environment: ok
