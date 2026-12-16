# Suite report: batch SGS-247-SGS-247 (branch sgs-247-search-template, base main)

## Run

- Scratch checkout: `suite-SGS-247-SGS-247` at `33fc13038ba49c4e6362fff68423f6067c848734` (top branch `sgs-247-search-template`). Created with `checkout.sh scratch`; HEAD confirmed equal to the named SHA.
- Setup and unit command, one `run.sh` call: `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test` (`commands.acceptanceSetup` followed by `commands.unit`). `commands.codegen` is empty, so no codegen step ran.
- `commands.acceptanceSetup` is set, so it ran first. It linked node_modules from the cache and ran `playwright install chromium`.
- Log: `/tmp/claude-1000/suite-SGS-247-SGS-247/unit.log`.
- Full-suite summary line: `Test Files  116 passed | 1 skipped (117)`, `Tests  3846 passed | 2 skipped (3848)`, duration 10.90s.
- `git status --porcelain` after the run: empty. The tree is clean.

## Environment

- Declared: `engines.node` is `24.x` in `package.json`. Installed through run.sh (`commands.shellSetup`): `v24.22.2`. Match, so `environment: ok`.

## Skipped tests

Both skipped tests are in `lib/aoe4-build-order/blob-build-store.live.test.ts`, in `describe.skipIf(process.env.BLOB_LIVE !== '1')('Blob store against a real store')`.

- Cause: `BLOB_LIVE` is not set, and the live Vercel Blob store (`BUILDS_STORE_ID`) cannot be provided in the factory environment.
- This is a permitted, stated skip: REPO.md `## Tooling gaps` names it as unavailable in the factory environment, with the owner's acceptance (2026-12-01, Q161). The verdict stays PASS.

## Not run

- `commands.build` and `commands.lint` were not run. `commands.unit` is set, so they are not needed under the step 4 fallback.

## Result

PASS. Command run: `npm test` (Vitest `vitest run`) after `commands.acceptanceSetup`. Branch SHA: `33fc13038ba49c4e6362fff68423f6067c848734`. No failures.

## Verdict

verdict: PASS
sha: 33fc13038ba49c4e6362fff68423f6067c848734
environment: ok
