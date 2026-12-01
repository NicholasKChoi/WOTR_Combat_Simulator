# SGS-221 review 8 (delta)

- Ticket: SGS-221 (build set record, store and API, OpenAPI 2.8.0), Feature, risk high.
- Delta mode on a tip this gate bounced: review 6 bounced `ab3749624a9633624ec8d67faeb718576e4315da` with five Required fixes. This review checks that each fix landed as written and that the change touches nothing else.
- Branch `sgs-221-build-set-api`, tip `ea332a4931125b7ce19f8b202a2af5b124174991`. Delta `ab37496..ea332a4` is one commit that changes 4 files (10 lines added, 9 removed).
- Scratch: `worktrees/review-sgs-221-build-set-api` (removed after this report).

## Blocking findings

None.

## Required fixes from review 6, checked

1. `lib/aoe4-build-order/build-sets.ts:86-90` doc comment: **landed verbatim.** It matches the code. `:92` returns the not-an-object 400 first, `:93-94` returns the byte-size 413, and the schema runs at `:95`.
2. `docs/aoe4-build-order-format.md:331-335` bullet: **landed verbatim.** The message `request body: must be a JSON object` matches `notAnObjectError` (`api-route.ts:36`). Every fact review 6 listed is still in the bullet.
3. `docs/api/openapi.json:3567` (`createBuildSet`): **landed verbatim.** Only that sentence changed.
4. `docs/api/openapi.json:3955` (`updateBuildSet`): **landed verbatim.** Only that clause changed. The contract spec's prose assertions (`aoe4-build-sets-api-contract.spec.ts:63-68`: `4096`, `Invalid JSON`, the 16 kb phrase) still match both descriptions, and the 413 response descriptions are untouched. The file still parses as JSON.
5. `lib/aoe4-build-order/build-sets.test.ts:42`: **landed.** The row is now `['3 members', [C, A, B]]`. That order is not sorted (`C` > `A`), so returning sorted members fails the `toStrictEqual` at `:44`. The implementer recorded break b27 (members sorted at `build-sets.ts:101`), which fails at `build-sets.test.ts:44`, the row's own assertion.

The delta changes nothing outside these five edits.

## Acceptance criteria

The criteria were all judged in review 6. The delta changes only prose and one test row, so every verdict there stands:

1-15, 17: **pass**, unchanged from review 6.
16 (respec 1) Docs: **pass**. Findings 1-4 of review 6, the only defects against this criterion, are fixed.

The ticket has no criteria tagged `(rework N)` other than the Required-fixes checklist checked above.

## Invariants

- A1, A2, A3: **hold**. The delta touches no game rule, resource spend or simulation path.
- S3: **holds**. The delta changes no code behavior.

## Mutation record

- I ran `mutation-items.sh <scratch> origin/main` over the full range. It printed `at ea332a4931125b7ce19f8b202a2af5b124174991 676e3a7a35a7b601`, which equals the hash in `SGS-221-implementer-7.md`. No acceptance-test report exists for SGS-221, so the hash comparison applies.
- The only changed item is `build-sets.test.ts:42 row ['3 members', [C, A, B]]`. Its row in implementer-7 is b27, which fails at `build-sets.test.ts:44`. No test line moved, so the other rows carry over from implementer-5, which review 6 checked.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so there was no bot run.

## Non-blocking notes

None new. Review 6's notes still apply.

## Coverage

- Reviewed `git diff ab37496..ea332a4` (4 files) against review 6's Required fixes.
- Ran `commands.lint`: tsc is clean and jscpd finds 0 clones in both configs. Ran `npx vitest run lib/aoe4-build-order/build-sets.test.ts`: 21 passed.
- UI inspection: not run, because the diff changes no UI. No page was loaded, because the delta changes only prose and a test row.
- No LSP tool was available.

## Verdict
verdict: APPROVE
tip: ea332a4931125b7ce19f8b202a2af5b124174991
