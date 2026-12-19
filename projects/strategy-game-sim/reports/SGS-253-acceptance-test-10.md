# SGS-253 acceptance-test 10

Branch sgs-253-search-form-model, tip 727b5ca085bdce035072a0644db3f7f911c5f990 (unchanged; no commit made).

## Tests written

None. The diff touches only `lib/aoe4-build-order/search/template.ts` (`readSearchDirectives`, the `parseSearchTemplate` refactor, the `SPEND_CATEGORIES` export), the new `template-form.ts`, and their Vitest files. The ticket has no UI, API route, worker or CLI change, and `template-form.ts` has no importer outside its test file. The Playwright harness (browser, HTTP, CLI script) cannot reach these pure functions. The unit tests the implementer wrote already cover the criteria. The diff adds and edits no acceptance spec.

## Run

The only boundary that reaches the refactored `parseSearchTemplate` is the search CLI (`cli-run.ts`). I ran its spec in one `run.sh` command, with `link-node-modules.sh` and `acceptance:setup` first: `npx playwright test acceptance/aoe4-build-search-cli.spec.ts`.

- Result: 16 passed, 0 failed, 0 skipped. The harness ran: Chromium was installed and the Playwright web server started.
- The CLI spec exercises the refactored parse path through the real script: issue line numbers (`line N: message` per issue), exit codes, determinism and `--save`.

## Skipped tests

None.

## Mutation checks

None. No test was added, and no row, case or assertion was added or changed, so there is nothing to break. No `mutate-<id>` scratch was created, so no `tree-record.sh` output exists. The task checkout was only read and the spec was run. `git status --short` in it was empty before the run.

## Failures

None.

## Criteria not expressible in this harness

Every criterion of SGS-253 (the `readSearchDirectives`, `searchFormLines`, `composeSearchTemplate`, `importSearchDirectives`, `locateTemplateIssue` and `bodyIssueMessage` contracts, the round trip over `data/aoe4-build-order/search/`, and the default-agreement test) is on a pure module with no page, route or CLI surface. The Vitest unit tests cover all of them. Playwright cannot drive them, so no acceptance test was written.

## Verdict
verdict: PASS
tip: 727b5ca085bdce035072a0644db3f7f911c5f990
