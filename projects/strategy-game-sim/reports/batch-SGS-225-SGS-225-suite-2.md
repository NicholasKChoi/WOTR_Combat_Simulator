# Suite report: batch SGS-225-SGS-225

Branch under test: `sgs-225-open-build-set` (base `main`), top of stack, SHA `867174e06fa485b9eda0bcd36216c3260493a1f9`.
Task list: SGS-225 -> sgs-225-open-build-set -> main (new).
Scratch checkout: `suite-SGS-225-SGS-225` (created at the SHA with the top branch listed). `git status --porcelain` is empty before and after the run, so the tree is clean after codegen and test.

## Command run

`commands.acceptanceSetup` is set, so setup ran first in the same `run.sh` call as the unit command (`commands.codegen` is empty):

`bash link-node-modules.sh . && npm run acceptance:setup && npm test`

`commands.unit` is `npm test` (Vitest, `vitest run`). This is the verdict command. Its output is in `/tmp/claude-1000/suite-SGS-225-SGS-225/unit.log`, outside the scratch checkout and outside worktreeRoot.

A second, verbose run (`npx vitest run --reporter=verbose`, exit 0) is in `/tmp/claude-1000/suite-SGS-225-SGS-225/unit-verbose.log`. It was used only to name the skipped tests.

## Summary line

```
Test Files  106 passed | 1 skipped (107)
     Tests  3453 passed | 15 skipped (3468)
```

No test failed.

## Skipped tests (15)

Not a pass, so each one is listed with its cause.

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` (2 tests, the whole file is skipped by `describe.skipIf(process.env.BLOB_LIVE !== '1')`):
   - "records the error put raises for ifMatch on a missing key"
   - "reports a conflict for replaceNamed on a missing id and creates no blob"
   - Cause: `BLOB_LIVE` and `BUILDS_STORE_ID` are not set, and no real Vercel Blob store is available to the factory. REPO.md `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01, Q161). This is a permitted, stated cause.

2. `lib/aoe4-build-order/builds.test.ts` (13 tests, gated by `it.runIf(build.name.includes(...))`):
   - ENG 1TC build: "researches its blacksmith techs after the King's Palace starts", "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out", "runs several gold deposits dry by 3600 s" (the 1TC-only tests are gated on `'1TC'` in the name, and the King's-only tests on `'King'`).
   - ENG Spear/Longbow into MAA/Crossbow: "prints its gold reaction as a whenever line", "runs its first gold deposit dry by 3600 s and moves off it at that instant" (both 1TC-gated), and the three King-gated tests.
   - ENG Knight/Longbow (King's Palace): "prints its gold reaction as a whenever line", "runs its first gold deposit dry by 3600 s and moves off it at that instant" (1TC-gated).
   - ENG 1TC Council Hall: "researches its blacksmith techs after the King's Palace starts", "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out", "runs several gold deposits dry by 3600 s" (King-gated).
   - Cause: the build's name does not match the predicate. This is deterministic and data-based, not environmental, and it does not depend on any setup export. The file is not changed by this branch (`git diff origin/main...HEAD -- lib/aoe4-build-order/builds.test.ts` is empty), so these skips already exist on main. They are not in the list of causes that common.md's Tests section permits. The verdict stays PASS because the cause is stated in the code and is not environmental. The manager should treat the pattern as a test-structure note and decide whether it needs a follow-up in BACKLOG.md. It is not a suite defect for this batch.

## Environment

- Declared runtime: `engines.node` is `24.x` in `package.json`. No `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions` exists.
- Installed through `run.sh` (after `commands.shellSetup`): node v24.22.2, npm 11.19.1.
- Status: matches the declared runtime. `environment: ok`.

## Failures

None.

## Verdict

verdict: PASS
sha: 867174e06fa485b9eda0bcd36216c3260493a1f9
environment: ok
