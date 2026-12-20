# SGS-256 acceptance-test report (9)

- Branch: `sgs-256-page-search`, tip `e4b09ed94cce457681d1a2960885b7835f586322` (unchanged; I committed nothing)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-256-page-search`, clean working tree

## Tests written

None. The diff already adds `acceptance/aoe4-page-search.spec.ts` (652 lines, 33 test runs). I read it against the ticket's acceptance criteria that are observable through the page, and each one has a test:

- Toggle order, panel mount, hide without unmount, no worker before Run: `Search is the third toggle button...`
- Real worker, in-flight count strictly between 0 and the budget, never decreasing, rows best first, worker `close`: `a budget-20 search runs in one worker...`
- Responsiveness during a run: `the page stays responsive during a run...`
- Stop keeps the table and count, worker closes, stop reason: `Stop keeps the table...`
- `Search (running)` label, a run survives a build choice: `a run survives leaving the view...`
- Template issues, returns to Run: `a template with no holes lists the issue...`
- Enter neither runs nor submits: `Enter in a form field...`
- Apply (best row, duration, `(edited)`, simulate request) and Apply while a run is in flight: the `Apply` describe
- Busy guard for Apply and Add to set: `do nothing while a build load is held, and act once it ends`
- Add to set append path (name, id order, set name unchanged, `Adding…`, second click), discard confirm, no confirm without an open set: the `Add to set` describe
- Add to set New set path (template, saved build, three-member set, set not owned, replacing an open form, focus): the `New set path` describe
- State that outlives the click (edit key after reload, revision after append): the `state that outlives the click` describe
- Failures (500, 429, PUT failure, message cleared): the `failures` describe
- Layout at 1200, 1280 and 1800 px: the `layout` describe

The pure-function criteria (`bestBuildName`, `addToSetPlan`, `addToSetFailureMessage`, `status` on failures, the help dialog sections) are unit tests the implementer added. They are outside this gate's scope. Writing more would duplicate covered criteria.

## Run

One `run.sh` command, setup first: `link-node-modules.sh . && npm run acceptance:setup && timeout 540 npx playwright test` on four files:

- `acceptance/aoe4-page-search.spec.ts`
- `acceptance/aoe4-build-order-inline-issues.spec.ts`
- `acceptance/aoe4-results-split.spec.ts`
- `acceptance/aoe4-split-tab-order.spec.ts`

The last three are the existing specs that read `editor-view-text` and `editor-view-table`. The harness ran: Playwright started its own `next dev`, and Chromium was provisioned by `acceptance:setup`.

Result: 46 passed, 0 failed, 0 skipped (1.8 min).

## Skipped tests

None.

## Mutation checks

None to run. I added no test, table row, claimed case or assertion, and edited no existing test, so the checked unit is empty. I did not mutation-check the implementer's spec. Its record belongs to the implementer, and review checks it. I created no `mutate-` scratch, so there are no `tree-record.sh` outputs. I edited nothing in the task checkout, and `git status` is clean at the tip above.

## Failures

None.

## Criteria not expressed in this harness

- The built worker chunk under `next build` is the owner's preview check (M17.3). The ticket scopes it out of the factory, and the spec records a real worker run under `next dev`.

## Verdict
verdict: PASS
tip: e4b09ed94cce457681d1a2960885b7835f586322
