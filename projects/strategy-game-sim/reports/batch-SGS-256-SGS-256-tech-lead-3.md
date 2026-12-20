# Tech-lead: batch SGS-256-SGS-256

## Decision

I found no blockers and no untested hotspots, so I pushed the branch and opened a draft PR.

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262
  - Base: `main`. New PR, task SGS-256, branch `sgs-256-page-search`.
  - Head pushed: `e4b09ed94cce457681d1a2960885b7835f586322`.
  - `pr.sh create` set the title to `feat: Mount Search as the third Build view with Apply and Add to set, and document and test it`. `pr.sh body` wrote the body (`body #262 rewritten`).

### Merge risk
**high** - Add to set writes to the user's server-side build sets (a set PUT a revert does not undo), and the page now runs work in a Web Worker (new concurrency)

### Review focus
- [`pages/apps/aoe4-build-order.tsx:595-607`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-aea44dd8df67afd590f57f83436ad63a0375df14a7656d7660754745f759188bR595-R607) - the set PUT sends the name, members and revision captured at the click; a wrong name or member order would rename or reorder a user's saved set on the server, and a stale revision would turn the next Edit set save into a 412 - check that `target.name` and `members` come from the open set as it was at the click - pinned by [`acceptance/aoe4-page-search.spec.ts`: with an owned open set with room appends the new build, keeps the set name and makes it the active member](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-26f4f52d3e182b3b247d341a3be7e44a9ab5a8446d44281b0594fcf1e38ec31aR418-R446) and [`acceptance/aoe4-page-search.spec.ts`: after the append path My sets holds the revision the PUT returned](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-26f4f52d3e182b3b247d341a3be7e44a9ab5a8446d44281b0594fcf1e38ec31aR558-R574)
- [`pages/apps/aoe4-build-order.tsx:556-593`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-aea44dd8df67afd590f57f83436ad63a0375df14a7656d7660754745f759188bR556-R593) - the `busy` guard and the `adding` flag that counts into `busy`; without them a second click, or a click during a build load, would post duplicate builds or append to a set that is being replaced - check that the guard runs before the discard confirm and before any request - pinned by [`acceptance/aoe4-page-search.spec.ts`: do nothing while a build load is held, and act once it ends](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-26f4f52d3e182b3b247d341a3be7e44a9ab5a8446d44281b0594fcf1e38ec31aR384-R414)
- [`pages/apps/aoe4-build-order.tsx:717-729`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-aea44dd8df67afd590f57f83436ad63a0375df14a7656d7660754745f759188bR717-R729) - the panel stays mounted behind `hidden`, and the worker is created only inside `createWorker`; unmounting on a view switch would drop a run, and a worker that is never terminated would keep a core busy - check that `new Worker` stays inside the callback (server render and `next build` never construct one) - pinned by [`acceptance/aoe4-page-search.spec.ts`: Search is the third toggle button; it shows the panel alone, and Text and Table hide it without unmounting it](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-26f4f52d3e182b3b247d341a3be7e44a9ab5a8446d44281b0594fcf1e38ec31aR196-R232) and [`acceptance/aoe4-page-search.spec.ts`: Stop keeps the table and the count, closes the worker and reads stopped](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/262/files#diff-26f4f52d3e182b3b247d341a3be7e44a9ab5a8446d44281b0594fcf1e38ec31aR284-R299)

### Hotspot pinning
For each Review focus entry, I read the assertions of the test that pins it:

- **Entry 1** (spec :418-446, :558-574):
  - It asserts that the set read back has members `[old0, old1, new]`, in that order.
  - It asserts that the set name equals `FIXTURE_SET_NAME`.
  - It asserts the POST name and duration, and that the active member position is 3.
  - It asserts that the stored My sets revision equals the revision the PUT returned, and that the next Edit set save is answered 200.
- **Entry 2** (spec :384-414, plus the second-click check in :418-446):
  - While the load is held, it asserts that no POST was sent, the view, duration and edited flag are unchanged, and no message is shown.
  - After release, it asserts that both actions act.
  - A second click while adding sends no second POST.
- **Entry 3** (spec :196-232, :234-267, :284-299):
  - It asserts that no worker exists before Run and one exists after.
  - It asserts that the panel is hidden (`toBeHidden`) but still mounted (`toHaveCount(1)`), and that the hole, body and rows are unchanged on return.
  - It asserts that the worker `close` event fires after the run ends and after Stop.

## Reviewed

- **Commits**: `93ff44d3bd29e8449c239777040b1a7597ef461c...e4b09ed94cce457681d1a2960885b7835f586322`, 4 commits: c078ce6, 43b1872, 68e7959 and e4b09ed. All four belong to SGS-256, so the stack check passes. The bottom base is `merge-base origin/main sgs-256-page-search`, and SGS-255 is integrated. There are no base-only branches.
- **Diff size**: 17 files, +961/-47.
- **Reviewable logic**: +159/-21 in these files:
  - `pages/apps/aoe4-build-order.tsx`
  - `build-input.tsx`
  - `named-build-client.ts`
  - `search-add-to-set.ts`
  - `search-panel.tsx`
  - `save-build.tsx`
  - `page-help.tsx`
- **Read in full**: the page, client, toggle and panel hunks. I also read the page's existing `sendSetWrite`, `saveNewSet`, `saveEditedSet`, `discardDeclined` and `setSecret` derivation (`pages/apps/aoe4-build-order.tsx:242`, `:474-536`).
- **Spec**: I read `acceptance/aoe4-page-search.spec.ts` :196-300 and :384-575.

### Flags checked
- **Invariants A1, A2 and A3** (their Paths match): not touched. The page adds no game number, pays for nothing, and reads no clock or random source. The search itself is earlier, integrated work.
- **Invariants S1 to S3**: the diff touches no `utils/`, `components/layout.*` or `styles/` file.
- **Irreversibility**: no schema, migration or route change. `NamedSaveFailure.status` is additive. Add to set's server writes are user actions on existing routes.
- **Concurrency**: the Web Worker is new. It is created only on Run, the tests show it terminated on done and on Stop, and the page guards set writes with `busy`.
- **Security**: no new routes, permissions or secrets. The edit secret is stored through the existing `remember` path, the same one Save as copy uses. Ownership comes from `setSecret`, which already excludes refused sets (`:242`).
- **Open questions**: none. PROJECT.md has none and the ticket has none.
- **criticalPaths**: no `criticalPaths` symbol is touched.

## Non-blocking notes

- `pages/apps/aoe4-build-order.tsx:559`: `name: openSetEntry?.name ?? ''` would send an empty set name in the PUT if an open set had no entry in `entries`. I found no producer: every open path adds the set entry through `withLoadedEntry`. If it happened, the server would likely refuse the name and the flow would show the not-added message. It is a note, not a correctness blocker.
- In the same function, if `plan` returns `append` but `target` is null (`openSet` and `setSecret` set while `openSetId` is null), the build is saved and nothing else happens, with no message. I found no producer, because `setSecret` is only non-null when `openSetId` is non-null (`:242`).
- `next build` also copies the raw `search.worker.ts` source to `.next/static/media/`, beside the real worker chunk, and nothing references it (review note). There is no secret in it. I added it to the first Preview check: confirm that the deployed worker loads the `static/chunks/` worker chunk.
- The built worker chunk is checked only on the owner's preview (M17.3), as the ticket scopes. Review read the build output and saw a Turbopack worker loader over `static/chunks/turbopack-worker-*.js`.
- The PR body has no issue line, because the ticket's Source names no `GitHub issue #<n>`.
- The stack footer lists only #262, because no open PR is stacked on or under this task.
- I put the attribution line just above the `<!-- cf-stack -->` marker, so the footer stays the last part of the body.

## Verdict
verdict: OPENED
pr: SGS-256 262 e4b09ed94cce457681d1a2960885b7835f586322 new
