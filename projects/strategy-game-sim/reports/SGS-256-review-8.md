# SGS-256 review (8)

- Ticket: SGS-256 (Feature, risk high), branch `sgs-256-page-search`, tip `e4b09ed94cce457681d1a2960885b7835f586322`
- Base: `origin/main` (SGS-255 integrated). First review, full branch (`git diff origin/main...HEAD`, 17 files).
- Scratch: `worktrees/review-sgs-256-page-search`.

## Blocking findings

None.

## Acceptance criteria

1. `status` on every failure: **pass**. `named-build-client.ts:43-54` sets `status` in every `failureOf` branch. The table test `named-build-client.test.ts:113-130` checks create, update and rename for 412, 401, 403, 404, 400, 413, 429, 503, 500 and `null` for a rejecting fetch with `toStrictEqual`. The 2xx-rejected rows are at :71-78 and :97-104.
2. `bestBuildName`: **pass**. `search-add-to-set.ts:10-13`. The tests at `search-add-to-set.test.ts:9-24` cover trim, empty, whitespace-only, and a cut from the start for both a long name and a long label. A `.slice(-MAX)` cut would fail :23.
3. `addToSetPlan`: **pass**. `search-add-to-set.ts:16-19` uses `BUILD_SET_MAX_MEMBERS`. The boundary tests (cap−1 appends, cap gives New set), the not-owned case, no set, and `[sel,new]` / `[new]` are at :28-45.
4. `addToSetFailureMessage`: **pass**. The table at :48-56 has a 429 row that keeps its own message and 500/400/null rows that get the fixed text. Either wrong implementation fails a row.
5. Help dialog: **pass**. `page-help.test.ts:61-68` checks the second section's id, the "three editor views" title, that "two editor views" is gone, and the Search paragraph. The existing seven-section test is unchanged.
6. Toggle and mount: **pass**. See spec :196-232: order Text, Table, Search; `aria-pressed`; panel alone; `toBeHidden` plus count 1 on Text and Table; hole, body and rows kept; no worker before Run (:209) and one after (:213). Text and Table behave as before according to the implementer's runs of the 30 toggle, set and named-build specs (365 tests passed).
7. A real worker search: **pass**. See :234-267: the in-flight count is strictly between 0 and 20 while Stop shows, counts are sampled every 10 ms and never decrease, scores are non-increasing in one evaluate (with `length > 1` checked first), and the worker closes.
8. Responsive during a run: **pass**. :269-282. The main-thread shim break fails :275.
9. Stop keeps the table: **pass**. :284-299 checks the rows, the count is not below the count at the click, the stopped reason, no further change after 1 s, and the worker closes.
10. A run survives leaving the view: **pass**. :301-324.
11. A template with issues: **pass**. :326-336 checks the holes-field issue, `aria-invalid`, Run shown again, and that one worker was created and closed.
12. Enter neither runs nor submits: **pass**. :338-348.
13. Apply: **pass**. :352-380. `applySearch` at `pages/apps/aoe4-build-order.tsx:547-554` matches the ticket: `editText`, duration, `setView('text')`, `autoRun.flush`.
14. Busy guard: **pass**. Both handlers start with `if (busy) return` (:548, :557) and `busy` includes `adding` (:215). Spec :384-414. See the note on the confirm part.
15. Append path: **pass**. :418-446 checks the name `Alpha build search best`, the template duration, the members read back with the new id last, the set name unchanged, active member 3, `Adding…` and disabled, the select disabled, and that a second click sends no POST.
16. Discard confirm: **pass**. :448-477.
17. New set path: **pass**. :480-520 covers a template, a `?n=` shared build, an owned set with three members, and an unowned set, with no PUT. Cancel then New set starts empty.
18. Open form replaced, and focus: **pass**. :522-538.
19. State that outlives the click: **pass**. :542-574 checks a reload then a rename with the stored key (200), the My sets revision equal to the PUT's, and an Edit set save answered 200.
20. Failures: **pass**. :578-614 covers a 500 with the exact text, no PUT and no build added; a 429 with the Retry-After text; a PUT failure with the exact text, the build kept and the members unchanged; and the message cleared on the next click.
21. Layout: **pass**. :621-652 reads every value in one evaluate under `expect.poll` at 1200, 1280 and 1800. The UI inspection below agrees.
22. Build, lint, unit: **pass**. I re-ran each in the scratch:
    - `npx next build` passes.
    - `npx tsc --noEmit` is clean and `npm run lint:dup` finds 0 clones.
    - `npm test`: 130 files and 4224 tests passed, with 2 skips (the accepted live-blob skips).
    - Existing assertions are unchanged except the whole-failure comparisons, which the ticket's test rule allows.
23. Docs: **pass**. I read every claim against the code. A grep for statements that name only two views ("text and table", "two editor", "text/table", "either view", "both views", "two views") finds none in the UI doc, the help, `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md` or `README.md`. The search doc pointer is at `docs/aoe4-build-order-search.md:6-7`. The README and ARCHITECTURE rows name the new modules and the one worker. `git grep "new Worker"` finds only `pages/apps/aoe4-build-order.tsx:722`, and `search-worker-handler.ts` imports `lib/` only.
24. Page-search spec passes alone, and touched specs still pass: **pass, by record**. I ran no acceptance tests (review rule). The implementer reports 26/26 at `e4b09ed`, plus the touched-spec groups at 125, 153 and 87 passed.
25. No INVARIANTS.md regressions: **pass**. Invariants below.

## Invariants touched

- **A1**: holds. The diff adds no game number, and the worker gets data only through `loadGameData('english')`.
- **A2**: holds. The diff pays for nothing.
- **A3**: holds. The page path reads no clock or random source. The worker's `Date.now` (SGS-254) only throttles progress posts.
- **S1**: holds. No cross-app import.
- **S2**: unaffected.
- **S3**: holds. The budget cap is enforced by the template grammar in the worker, and the page adds no unbounded input.

spec-checklist:
- Key surfaces names match the ticket's On merge line.
- No Out of scope item is built.
- No open question.
- No dead enum values.
- AoE4 A1-A3: as above.

## Contract checks

- Names match design/M17.md Contracts and Callers: the `SearchPanel` props, `EditorView` `'search'`, and `NamedSaveFailure.status`. The `onAddToSet(text, durationSeconds, name)` fallback and the 100-character cut apply in the page.
- The page closes no seam the design names: `createWorker` is injected, and the `civ` field and apply-any-row seams are untouched.
- Pre-existing tests edited: only `named-build-client.test.ts` whole-failure comparisons, which the ticket allows. `page-help.test.ts` only gains a test.
- Mutation record: `mutation-items.sh check <task checkout> origin/main SGS-256-implementer-7.md` printed nothing (exit 0), so every item has a row with a real failing line and the hash is current. I spot-read the claim rows for each multi-claim test name (:196, :234, :284, :301, :352, :384, :418, :480, :510, :522, :542, :558, :578, :606, :623, and the unit tables). Each claim's failing assertion checks that claim. No break I read was run against code that changed after it was recorded: the spec edits in `68e7959` and `e4b09ed` were re-run, as the report states.

## Built worker chunk

The ticket leaves this to the owner's preview check. I read the `next build` output:
- The page's `createWorker` compiles to `e.r(8201)(Worker)`, a Turbopack worker loader over `static/chunks/turbopack-worker-*.js`.
- The bundled worker code (`self.onmessage` with the handler) is in its own chunk, which supports the bundling assumption.
- The build also emits an unreferenced copy of the raw `search.worker.ts` source under `static/media/`. It is harmless, but it is in the public static output. See the notes.

## UI inspection

The preview (`npx next dev`) was served from the task checkout. One Playwright script loaded `/apps/aoe4-build-order` at 1200, 1280, 1800 and 390 px. In the Search view it put five states on screen:
- idle;
- issues (Run with no holes);
- running (one hole with a long name, budget 20, read 300 ms after Run);
- done;
- Add to set failed (POST routed to 500).

Results:
- **Overflow (clipped content)**: none, except the long-name hole `input` scrolling its own value (199 > 105 px). That is how a text input behaves, not clipped layout.
- **Sibling overlaps**: none, in any state or width.
- **Mid-word wraps**: none.
- **Build panel and Build column**: they never scroll sideways at 1200, 1280 or 1800. At 390 only the document scrolls, which is the documented below-1200 behavior.
- **Toggle states**: Search pressed reads `Search`. While running it reads `Search (running)` with the active background `rgb(108, 117, 125)`, against transparent for Text and Table.
- **Screenshots**: I read `done-page-1280.png`, `done-1800.png` and `addfail-1200.png`. They show the Run, Apply and Add to set row, `Evaluated 20 of 20`, the stop reason and `The best build could not be saved.` as a plain sentence. The element screenshots of the panel inside the scrolling Build column also caught page content from above the column. That is a capture artifact, so the table itself is judged by the checks above and the spec's layout test.
- The server was stopped (`serve.sh stop 3877`).

## Linter

`npx tsc --noEmit` clean; `npm run lint:dup` 0 clones. No ESLint config exists (REPO.md Tooling gaps).

## Bot reconciliation

No `reviewBot.cli` or `rulesFile` is configured, so there was nothing to reconcile.

## Conventions

- The page code follows its siblings:
  - `appendToSet` mirrors `saveEditedSet` (`pages/apps/aoe4-build-order.tsx:510-524`): `sendSetWrite`, `rememberSet`, the `setOpenSet` revision update, then `setSetForm(null)` and `startOpenSet(..., { preferred })`.
  - The new-entry handling mirrors `recordCreated` (:450-454).
  - `remember` is exported from `save-build.tsx`, not copied.
- The module style matches: 4-space indent and no semicolons in `search-add-to-set.ts` and `build-input.test.ts`.
- The spec follows `aoe4-build-sets.spec.ts`: `gatedTest`, `createSetAs`, `openBuildSetLink`, `holdRequests`. Its two loop-generated tests (:506, :622) follow the repo's parametrized style.
- No hand validation at a trust boundary, and no copied test blocks.

## Non-blocking notes

- `acceptance/aoe4-page-search.spec.ts:384-414`: criterion 14 says Add to set "shows no confirm" while busy, but the test has no open set, so no confirm could appear whatever the guard order. A break that moves `discardDeclined()` above `if (busy) return` in `addSearchBest` (`pages/apps/aoe4-build-order.tsx:557-561`) would show a confirm while busy and still pass. That needs an owned open set, an edited editor and a held member load. The code is correct, and the criterion's own "fails if either acts" clause is covered.
- `pages/apps/aoe4-build-order.tsx:568`: the literal `'Custom build'` repeats `CUSTOM_BUILD_NAME` in `components/apps/aoe4-build-order/build-library.ts:43` (not exported). `save-build.tsx:321` has the same literal already, and the fallback looks unreachable because `selected` is always an entry key. Exporting the constant would keep the three in step.
- `components/apps/aoe4-build-order/search-panel.tsx:197-201`: `search-add-message` is a wrapper `div` added only to carry the hook around the existing `search-add-to-set-message` paragraph, and `search-duration` sits on the field's wrapper, not its input (the spec uses `.locator('input')`). These are harmless extra elements. The ticket asked to add the hooks, not rename them.
- Build output: `next build` copies the raw `components/apps/aoe4-build-order/search.worker.ts` source to `.next/static/media/search.worker.<hash>.ts`, beside the real bundled worker chunk. Turbopack also emits the `new URL(...)` asset, and nothing references it. The owner's preview check (M17.3) may want to confirm the deployed worker loads the chunk, not that file.

## Coverage

- **Read**: all 17 changed files. I also read the page's set and choose flows (`pages/apps/aoe4-build-order.tsx:181-628`), `search-panel.tsx` (the view, run controls, holes and body), `named-build-client.ts`, the toggle and set panel in `build-input.tsx`, and the implementer report 7.
- **Ran in the scratch**: tsc, lint:dup, the full `npm test`, `next build`, `mutation-items.sh check`, and the UI inspection.
- **Not run**: acceptance and e2e specs (review rule); I judged them by reading the spec and the implementer's run and mutation record. The REPO.md Every-diff step "load each touched page with `npm run dev`" was done through the UI inspection.
- REPO.md checklist sections applied: Every diff, and AoE4 build order. The combat, Starcraft, Shared code and golang sections were not touched.

## Verdict
verdict: APPROVE
tip: e4b09ed94cce457681d1a2960885b7835f586322
