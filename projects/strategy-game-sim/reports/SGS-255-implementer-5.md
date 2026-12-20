# SGS-255 implementer report 5

- Ticket: SGS-255 (Search view run controller, table model, panel), risk standard
- Branch: `sgs-255-search-view`, base `main` (SGS-253 and SGS-254 are in `main`)
- Tip: `0e352f93b606bc040214f8ff24ba891c26521651`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-255-search-view`
- Resumed from commit `991ff60` (earlier interrupted run, no report). I verified every Acceptance criterion against it: the production code already met them; the work left was the mutation record, three tests that could not fail, and two tests whose names claimed more than they checked. `checkout.sh task` printed `reused ... 991ff60`; the checkout had no `origin/sgs-255-search-view`, so the own-commit check is skipped (no origin ref).

## Files touched (this pass, on top of 991ff60)

- `components/apps/aoe4-build-order/search-panel.tsx`: result table picks the empty state by `first === undefined` alone (the `model.emptyText !== null ||` half was implied by it and no break could fail it).
- `components/apps/aoe4-build-order/search-panel.test.ts`: the move-lines test now also renders move issues together with run issues; the empty-state test also checks Add to set is disabled with no run; dropped a `.not.toContain` assertion that the exact-message assertion above it already implies.
- `components/apps/aoe4-build-order/search-run.test.ts`: two test names narrowed to what they check (`reports a start, a progress and a done to onChange with the new state`, `ignores messages and onerror from the worker of a previous run after a second start`, `terminates the running worker, and ignores its messages and onerror afterwards`).
- `components/apps/aoe4-build-order/search-table-model.test.ts`: dropped `new Set(rejections.map(text)).size === 3`, which holds whatever the kind names are because each text embeds a distinct count.

The whole branch against `main` (10 files, from 991ff60 and this pass): `lib/aoe4-build-order/search/template.ts` (+`parseTemplateSeconds`), `template.test.ts`, `search-run.ts`, `search-table-model.ts`, `search-panel.tsx`, `search-panel.module.css`, `search-test-helpers.ts` and the four test files above.

## Tests run

- `npx vitest run components/apps/aoe4-build-order lib/aoe4-build-order/search` at the tip: 58 files, 1875 tests passed.
- `npm test` (full suite) at `7fb70f5`, before the two later test-only commits: 128 files passed, 1 skipped; 4202 passed, 2 skipped (the pre-existing `blob-build-store.live.test.ts` skip named in REPO.md Tooling gaps). After the last two commits only test files of the four components changed and the 58-file run above covers them.
- Invariants encoded: the controller ignores any message or `onerror` whose run is not current (including after `stop`, `dispose` and a `start` that goes to `issues`); every end state terminates the worker; `createWorker` throwing clears progress and template while `onerror` and `error` keep them; the table model reads the category from the form copy kept at Run; `parseTemplateSeconds` equals the parser's own result and is null exactly when the parser rejects a time; the panel shows Stop only while running, no table in `issues`, Apply and Add to set only with an accepted row, and the design's tab order.
- No acceptance spec file added or edited; none run.

## Pre-existing tests edited

None. `template.test.ts` changed one import line and adds a `describe`; no existing assertion changed.

## Doc claims

- `lib/aoe4-build-order/search/template.ts:parseTemplateSeconds`: "A template time (`m:ss`) in seconds, or null when the parser would reject it; the range is not checked." True: it returns `seconds(text)` and catches its throw; `within` (the range check) is not called.
- `search-table-model.ts:searchTableModel`: "What the best-so-far table shows; `form` is the copy taken when the run started, never the live form." True: the only form it reads is its `form` parameter, and the panel passes `kept.template.form`.
- `search-test-helpers.ts:acceptedEntry`: "An accepted candidate with spend terms at 15:00 and 20:00 and a float penalty of 12.25; its text is `build <index>`." True: spend terms at 900 and 1200 seconds, `floatPenalty: 12.25`, `text: \`build ${index}\``.

## Pinned outputs

None.

## Bug ticket

Not a Bug ticket.

## Mutation checks

at 0e352f93b606bc040214f8ff24ba891c26521651 6ec1ab45f65b4afe

| item | break | rejected alternative | failing assertion |
|---|---|---|---|
| components/apps/aoe4-build-order/search-run.test.ts:53 | search-run.ts:46 initial state a stopped state | - | components/apps/aoe4-build-order/search-run.test.ts:54 |
| components/apps/aoe4-build-order/search-run.test.ts:54 | search-run.ts:46 initial state a stopped state | - | components/apps/aoe4-build-order/search-run.test.ts:54 |
| components/apps/aoe4-build-order/search-run.test.ts:57 | search-run.ts:101 templateText: body | - | components/apps/aoe4-build-order/search-run.test.ts:61 |
| claim components/apps/aoe4-build-order/search-run.test.ts:57 | a start posts exactly one request with the composed template text: search-run.ts:101 templateText: body (raw body, no form lines) | - | components/apps/aoe4-build-order/search-run.test.ts:61 |
| claim components/apps/aoe4-build-order/search-run.test.ts:57 | a new runId per start: search-run.ts:101 runId: 1 | - | components/apps/aoe4-build-order/search-run.test.ts:70 |
| claim components/apps/aoe4-build-order/search-run.test.ts:57 | running with an empty progress: search-run.ts:34 EMPTY_PROGRESS evaluated 1 | - | components/apps/aoe4-build-order/search-run.test.ts:62 |
| components/apps/aoe4-build-order/search-run.test.ts:61 | search-run.ts:101 templateText: body; search-run.ts:102 post twice | - | components/apps/aoe4-build-order/search-run.test.ts:61 |
| components/apps/aoe4-build-order/search-run.test.ts:62 | search-run.ts:34 EMPTY_PROGRESS evaluated 1 | - | components/apps/aoe4-build-order/search-run.test.ts:62 |
| components/apps/aoe4-build-order/search-run.test.ts:67 | search-run.ts:53 drop onChange(state) | - | components/apps/aoe4-build-order/search-run.test.ts:67 |
| components/apps/aoe4-build-order/search-run.test.ts:69 | search-run.ts:102 post the request twice when runId > 1 | - | components/apps/aoe4-build-order/search-run.test.ts:69 |
| components/apps/aoe4-build-order/search-run.test.ts:70 | search-run.ts:101 runId: 1 | - | components/apps/aoe4-build-order/search-run.test.ts:70 |
| components/apps/aoe4-build-order/search-run.test.ts:71 | search-run.ts:77 drop end() in start | - | components/apps/aoe4-build-order/search-run.test.ts:71 |
| components/apps/aoe4-build-order/search-run.test.ts:74 | search-run.ts:92 form: form (no copy) | - | components/apps/aoe4-build-order/search-run.test.ts:83 |
| claim components/apps/aoe4-build-order/search-run.test.ts:74 | the form copy is the form as at start: search-run.ts:92 form: form (no copy); also copyForm without holes copy | - | components/apps/aoe4-build-order/search-run.test.ts:83 |
| components/apps/aoe4-build-order/search-run.test.ts:83 | search-run.ts:92 form: form (no copy) | - | components/apps/aoe4-build-order/search-run.test.ts:83 |
| components/apps/aoe4-build-order/search-run.test.ts:86 | search-run.ts:92 `?? 1` instead of `?? 0` | - | components/apps/aoe4-build-order/search-run.test.ts:89 |
| claim components/apps/aoe4-build-order/search-run.test.ts:86 | durationSeconds 0 for an unparsable duration: search-run.ts:92 `?? 1` | - | components/apps/aoe4-build-order/search-run.test.ts:89 |
| components/apps/aoe4-build-order/search-run.test.ts:89 | search-run.ts:92 `?? 1` | - | components/apps/aoe4-build-order/search-run.test.ts:89 |
| components/apps/aoe4-build-order/search-run.test.ts:94 | search-run.ts:65 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:100 |
| claim components/apps/aoe4-build-order/search-run.test.ts:94 | each progress replaces the progress: search-run.ts:65 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:100 |
| components/apps/aoe4-build-order/search-run.test.ts:100 | search-run.ts:65 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:100 |
| components/apps/aoe4-build-order/search-run.test.ts:103 | search-run.ts:70 stoppedBy: 'exhausted' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | done with the progress: search-run.ts:70 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | stoppedBy budget: search-run.ts:70 stoppedBy: 'exhausted' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | stoppedBy exhausted: search-run.ts:70 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | terminates the worker: search-run.ts:68 skip end() for done | - | components/apps/aoe4-build-order/search-run.test.ts:108 |
| components/apps/aoe4-build-order/search-run.test.ts:107 | search-run.ts:70 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| components/apps/aoe4-build-order/search-run.test.ts:108 | search-run.ts:68 skip end() for done | - | components/apps/aoe4-build-order/search-run.test.ts:108 |
| components/apps/aoe4-build-order/search-run.test.ts:111 | search-run.ts:69 formLines: 0 | - | components/apps/aoe4-build-order/search-run.test.ts:116 |
| claim components/apps/aoe4-build-order/search-run.test.ts:111 | the issues: search-run.ts:69 issues: [] | - | components/apps/aoe4-build-order/search-run.test.ts:116 |
| claim components/apps/aoe4-build-order/search-run.test.ts:111 | formLines: search-run.ts:69 formLines: 0 | - | components/apps/aoe4-build-order/search-run.test.ts:116 |
| claim components/apps/aoe4-build-order/search-run.test.ts:111 | terminates the worker: search-run.ts:68 skip end() for issues | - | components/apps/aoe4-build-order/search-run.test.ts:117 |
| components/apps/aoe4-build-order/search-run.test.ts:116 | search-run.ts:69 formLines: 0 | - | components/apps/aoe4-build-order/search-run.test.ts:116 |
| components/apps/aoe4-build-order/search-run.test.ts:117 | search-run.ts:68 skip end() for issues | - | components/apps/aoe4-build-order/search-run.test.ts:117 |
| components/apps/aoe4-build-order/search-run.test.ts:120 | search-run.ts:71 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:127 |
| claim components/apps/aoe4-build-order/search-run.test.ts:120 | the message: search-run.ts:71 message: COULD_NOT_START_MESSAGE | - | components/apps/aoe4-build-order/search-run.test.ts:127 |
| claim components/apps/aoe4-build-order/search-run.test.ts:120 | the last progress: search-run.ts:71 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:127 |
| claim components/apps/aoe4-build-order/search-run.test.ts:120 | the template: search-run.ts:71 template: null | - | components/apps/aoe4-build-order/search-run.test.ts:127 |
| claim components/apps/aoe4-build-order/search-run.test.ts:120 | terminates the worker: search-run.ts:68 skip end() for error | - | components/apps/aoe4-build-order/search-run.test.ts:128 |
| components/apps/aoe4-build-order/search-run.test.ts:127 | search-run.ts:71 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:127 |
| components/apps/aoe4-build-order/search-run.test.ts:128 | search-run.ts:68 skip end() for error | - | components/apps/aoe4-build-order/search-run.test.ts:128 |
| components/apps/aoe4-build-order/search-run.test.ts:131 | search-run.ts:71 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:135 |
| claim components/apps/aoe4-build-order/search-run.test.ts:131 | null progress when the error comes before any progress: search-run.ts:71 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:135 |
| components/apps/aoe4-build-order/search-run.test.ts:135 | search-run.ts:71 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:135 |
| components/apps/aoe4-build-order/search-run.test.ts:138 | search-run.ts:53 onChange({ ...state }) and no onChange for a progress | - | components/apps/aoe4-build-order/search-run.test.ts:144 |
| claim components/apps/aoe4-build-order/search-run.test.ts:138 | a start reaches onChange: search-run.ts:53 drop onChange(state) | - | components/apps/aoe4-build-order/search-run.test.ts:144 |
| claim components/apps/aoe4-build-order/search-run.test.ts:138 | a progress reaches onChange: search-run.ts:65 assign state without set() | - | components/apps/aoe4-build-order/search-run.test.ts:144 |
| claim components/apps/aoe4-build-order/search-run.test.ts:138 | a done reaches onChange: search-run.ts:70 assign state without set() | - | components/apps/aoe4-build-order/search-run.test.ts:144 |
| claim components/apps/aoe4-build-order/search-run.test.ts:138 | with the new state: search-run.ts:53 onChange({ ...state }) | - | components/apps/aoe4-build-order/search-run.test.ts:145 |
| components/apps/aoe4-build-order/search-run.test.ts:144 | search-run.ts:65 assign state without set() | - | components/apps/aoe4-build-order/search-run.test.ts:144 |
| components/apps/aoe4-build-order/search-run.test.ts:145 | search-run.ts:53 onChange({ ...state }) | - | components/apps/aoe4-build-order/search-run.test.ts:145 |
| components/apps/aoe4-build-order/search-run.test.ts:150 | search-run.ts:61 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:160 |
| claim components/apps/aoe4-build-order/search-run.test.ts:150 | messages of a previous run are ignored: search-run.ts:61 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:160 |
| claim components/apps/aoe4-build-order/search-run.test.ts:150 | onerror of a previous run is ignored: search-run.ts:97 drop the `mine.id !== runId` check | - | components/apps/aoe4-build-order/search-run.test.ts:160 |
| claim components/apps/aoe4-build-order/search-run.test.ts:150 | the current worker still reports: search-run.ts:65 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:162 |
| components/apps/aoe4-build-order/search-run.test.ts:160 | search-run.ts:61 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:160 |
| components/apps/aoe4-build-order/search-run.test.ts:162 | search-run.ts:65 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:162 |
| components/apps/aoe4-build-order/search-run.test.ts:165 | search-run.ts:61 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:170 |
| claim components/apps/aoe4-build-order/search-run.test.ts:165 | a message with another runId is ignored even from the current worker: search-run.ts:61 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:170 |
| components/apps/aoe4-build-order/search-run.test.ts:170 | search-run.ts:61 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:170 |
| components/apps/aoe4-build-order/search-run.test.ts:171 | search-run.ts:61 end() before returning on a stale message | - | components/apps/aoe4-build-order/search-run.test.ts:171 |
| components/apps/aoe4-build-order/search-run.test.ts:174 | search-run.ts:115 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:187 |
| claim components/apps/aoe4-build-order/search-run.test.ts:174 | messages after stop are ignored: search-run.ts:110 terminate the worker without clearing run | - | components/apps/aoe4-build-order/search-run.test.ts:179 |
| claim components/apps/aoe4-build-order/search-run.test.ts:174 | messages after dispose are ignored: search-run.ts:115 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:187 |
| claim components/apps/aoe4-build-order/search-run.test.ts:174 | onerror after dispose is ignored: search-run.ts:97 drop the `run === null` check | - | components/apps/aoe4-build-order/search-run.test.ts:187 |
| claim components/apps/aoe4-build-order/search-run.test.ts:174 | a start after dispose does nothing: search-run.ts:75 drop `if (disposed) return` | - | components/apps/aoe4-build-order/search-run.test.ts:188 |
| components/apps/aoe4-build-order/search-run.test.ts:179 | search-run.ts:110 terminate the worker without clearing run | - | components/apps/aoe4-build-order/search-run.test.ts:179 |
| components/apps/aoe4-build-order/search-run.test.ts:187 | search-run.ts:115 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:187 |
| components/apps/aoe4-build-order/search-run.test.ts:188 | search-run.ts:75 drop `if (disposed) return` | - | components/apps/aoe4-build-order/search-run.test.ts:188 |
| components/apps/aoe4-build-order/search-run.test.ts:193 | search-run.ts:111 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:198 |
| claim components/apps/aoe4-build-order/search-run.test.ts:193 | terminates the worker: search-run.ts:110 drop end() in stop | - | components/apps/aoe4-build-order/search-run.test.ts:199 |
| claim components/apps/aoe4-build-order/search-run.test.ts:193 | state stopped with the last progress: search-run.ts:111 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:198 |
| claim components/apps/aoe4-build-order/search-run.test.ts:193 | stoppedBy stopped: search-run.ts:111 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:198 |
| components/apps/aoe4-build-order/search-run.test.ts:198 | search-run.ts:111 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:198 |
| components/apps/aoe4-build-order/search-run.test.ts:199 | search-run.ts:110 drop end() in stop | - | components/apps/aoe4-build-order/search-run.test.ts:199 |
| components/apps/aoe4-build-order/search-run.test.ts:202 | search-run.ts:109 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:215 |
| claim components/apps/aoe4-build-order/search-run.test.ts:202 | stop leaves the state unchanged (done, issues, stopped, idle rows): search-run.ts:109 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:215 |
| claim components/apps/aoe4-build-order/search-run.test.ts:202 | stop makes no onChange call: search-run.ts:109 call set(state) when not running | - | components/apps/aoe4-build-order/search-run.test.ts:216 |
| components/apps/aoe4-build-order/search-run.test.ts:215 | search-run.ts:109 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:215 |
| components/apps/aoe4-build-order/search-run.test.ts:216 | search-run.ts:109 call set(state) when not running | - | components/apps/aoe4-build-order/search-run.test.ts:216 |
| components/apps/aoe4-build-order/search-run.test.ts:219 | search-run.ts:115 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:223 |
| claim components/apps/aoe4-build-order/search-run.test.ts:219 | dispose terminates a running worker: search-run.ts:115 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:223 |
| components/apps/aoe4-build-order/search-run.test.ts:223 | search-run.ts:115 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:223 |
| components/apps/aoe4-build-order/search-run.test.ts:237 | search-run.ts:89 progress and template kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:242 |
| claim components/apps/aoe4-build-order/search-run.test.ts:237 | failed with the could-not-start message: search-run.ts:89 message: 'x' | - | components/apps/aoe4-build-order/search-run.test.ts:242 |
| claim components/apps/aoe4-build-order/search-run.test.ts:237 | progress null even after an earlier progress: search-run.ts:89 progress kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:242 |
| claim components/apps/aoe4-build-order/search-run.test.ts:237 | template null: search-run.ts:89 template kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:242 |
| components/apps/aoe4-build-order/search-run.test.ts:242 | search-run.ts:89 progress kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:242 |
| components/apps/aoe4-build-order/search-run.test.ts:243 | search-run.ts:77 drop end() in start | - | components/apps/aoe4-build-order/search-run.test.ts:243 |
| components/apps/aoe4-build-order/search-run.test.ts:245 | search-run.ts:109 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:245 |
| components/apps/aoe4-build-order/search-run.test.ts:248 | search-run.ts:99 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:253 |
| claim components/apps/aoe4-build-order/search-run.test.ts:248 | the last progress is kept: search-run.ts:99 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:253 |
| claim components/apps/aoe4-build-order/search-run.test.ts:248 | the template is kept: search-run.ts:99 template: null | - | components/apps/aoe4-build-order/search-run.test.ts:253 |
| claim components/apps/aoe4-build-order/search-run.test.ts:248 | the worker is terminated: search-run.ts:98 `run = null` instead of end() | - | components/apps/aoe4-build-order/search-run.test.ts:254 |
| components/apps/aoe4-build-order/search-run.test.ts:253 | search-run.ts:99 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:253 |
| components/apps/aoe4-build-order/search-run.test.ts:254 | search-run.ts:98 `run = null` instead of end() | - | components/apps/aoe4-build-order/search-run.test.ts:254 |
| components/apps/aoe4-build-order/search-run.test.ts:257 | search-run.ts:99 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:261 |
| claim components/apps/aoe4-build-order/search-run.test.ts:257 | null progress on onerror before any progress: search-run.ts:99 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:261 |
| components/apps/aoe4-build-order/search-run.test.ts:261 | search-run.ts:99 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:261 |
| components/apps/aoe4-build-order/search-run.test.ts:268 | search-run.ts:79 only the first directive | - | components/apps/aoe4-build-order/search-run.test.ts:273 |
| claim components/apps/aoe4-build-order/search-run.test.ts:268 | one directive issue per #search body line: search-run.ts:79 only the first directive | - | components/apps/aoe4-build-order/search-run.test.ts:273 |
| claim components/apps/aoe4-build-order/search-run.test.ts:268 | at the template line (formLines + body line): search-run.ts:81 line: body line only | - | components/apps/aoe4-build-order/search-run.test.ts:273 |
| claim components/apps/aoe4-build-order/search-run.test.ts:268 | no worker is created: search-run.ts:78 call deps.createWorker() before the directive check | - | components/apps/aoe4-build-order/search-run.test.ts:282 |
| components/apps/aoe4-build-order/search-run.test.ts:273 | search-run.ts:79 only the first directive | - | components/apps/aoe4-build-order/search-run.test.ts:273 |
| components/apps/aoe4-build-order/search-run.test.ts:281 | search-run.ts:12 message text changed | - | components/apps/aoe4-build-order/search-run.test.ts:281 |
| components/apps/aoe4-build-order/search-run.test.ts:282 | search-run.ts:78 call deps.createWorker() before the directive check | - | components/apps/aoe4-build-order/search-run.test.ts:282 |
| components/apps/aoe4-build-order/search-run.test.ts:284 | template-form.ts:206 body line + 1 | - | components/apps/aoe4-build-order/search-run.test.ts:284 |
| components/apps/aoe4-build-order/search-run.test.ts:290 | search-run.ts:76-77 bump runId and end() after the directive path, handle() without the run null check | - | components/apps/aoe4-build-order/search-run.test.ts:303 |
| claim components/apps/aoe4-build-order/search-run.test.ts:290 | the running worker is terminated: search-run.ts:76-77 bump runId and end() after the directive path | - | components/apps/aoe4-build-order/search-run.test.ts:298 |
| claim components/apps/aoe4-build-order/search-run.test.ts:290 | its messages are ignored afterwards: search-run.ts:76-77 bump runId after the directive path, handle() without the run null check | - | components/apps/aoe4-build-order/search-run.test.ts:303 |
| claim components/apps/aoe4-build-order/search-run.test.ts:290 | its onerror is ignored afterwards: search-run.ts:97 drop the onerror guard | - | components/apps/aoe4-build-order/search-run.test.ts:303 |
| components/apps/aoe4-build-order/search-run.test.ts:297 | search-run.ts:79 directives = [] | - | components/apps/aoe4-build-order/search-run.test.ts:297 |
| components/apps/aoe4-build-order/search-run.test.ts:298 | search-run.ts:76-77 bump runId and end() after the directive path | - | components/apps/aoe4-build-order/search-run.test.ts:298 |
| components/apps/aoe4-build-order/search-run.test.ts:303 | search-run.ts:76 bump runId after the directive path, handle() without the run null check | - | components/apps/aoe4-build-order/search-run.test.ts:303 |
| components/apps/aoe4-build-order/search-run.test.ts:304 | search-run.ts:78 call deps.createWorker() before the directive check | - | components/apps/aoe4-build-order/search-run.test.ts:304 |
| components/apps/aoe4-build-order/search-run.test.ts:309 | search-run.ts:3 BEST_ROWS = 3 | - | components/apps/aoe4-build-order/search-run.test.ts:310 |
| claim components/apps/aoe4-build-order/search-run.test.ts:309 | BEST_ROWS is the protocol constant: search-run.ts:3 BEST_ROWS = 3 | - | components/apps/aoe4-build-order/search-run.test.ts:310 |
| components/apps/aoe4-build-order/search-run.test.ts:310 | search-run.ts:3 BEST_ROWS = 3 | - | components/apps/aoe4-build-order/search-run.test.ts:310 |
| components/apps/aoe4-build-order/search-table-model.test.ts:15 | search-table-model.ts:41 rank: index | - | components/apps/aoe4-build-order/search-table-model.test.ts:16 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:15 | rows best first in the order given: search-table-model.ts:53 reversed rows | - | components/apps/aoe4-build-order/search-table-model.test.ts:16 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:15 | rank: search-table-model.ts:41 rank: index | - | components/apps/aoe4-build-order/search-table-model.test.ts:16 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:15 | text: search-table-model.ts:47 text: '' | - | components/apps/aoe4-build-order/search-table-model.test.ts:16 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:15 | score: search-table-model.ts:43 score: 0 | - | components/apps/aoe4-build-order/search-table-model.test.ts:16 |
| components/apps/aoe4-build-order/search-table-model.test.ts:16 | search-table-model.ts:41 rank: index | - | components/apps/aoe4-build-order/search-table-model.test.ts:16 |
| components/apps/aoe4-build-order/search-table-model.test.ts:17 | search-table-model.ts:58 emptyText always set | - | components/apps/aoe4-build-order/search-table-model.test.ts:17 |
| components/apps/aoe4-build-order/search-table-model.test.ts:20 | search-table-model.ts:42 holes sorted alphabetically | - | components/apps/aoe4-build-order/search-table-model.test.ts:21 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:20 | hole values in the order of the point keys: search-table-model.ts:42 holes sorted alphabetically | - | components/apps/aoe4-build-order/search-table-model.test.ts:21 |
| components/apps/aoe4-build-order/search-table-model.test.ts:21 | search-table-model.ts:42 holes sorted alphabetically | - | components/apps/aoe4-build-order/search-table-model.test.ts:21 |
| components/apps/aoe4-build-order/search-table-model.test.ts:24 | search-table-model.ts:44 spent: at | - | components/apps/aoe4-build-order/search-table-model.test.ts:25 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:24 | header carries the form copy category: search-table-model.ts:44 category constant 'villagers' | - | components/apps/aoe4-build-order/search-table-model.test.ts:25 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:24 | header carries the term time: search-table-model.ts:44 formatMinSec(at + 60) | - | components/apps/aoe4-build-order/search-table-model.test.ts:25 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:24 | the spent amount: search-table-model.ts:44 spent: at | - | components/apps/aoe4-build-order/search-table-model.test.ts:25 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:24 | the float penalty: search-table-model.ts:45 floatPenalty: 0 | - | components/apps/aoe4-build-order/search-table-model.test.ts:26 |
| components/apps/aoe4-build-order/search-table-model.test.ts:25 | search-table-model.ts:44 formatMinSec(at + 60) | - | components/apps/aoe4-build-order/search-table-model.test.ts:25 |
| components/apps/aoe4-build-order/search-table-model.test.ts:26 | search-table-model.ts:45 floatPenalty: 0 | - | components/apps/aoe4-build-order/search-table-model.test.ts:26 |
| components/apps/aoe4-build-order/search-table-model.test.ts:29 | search-table-model.ts:44 category constant 'buildings' | category read from another source than the form copy | components/apps/aoe4-build-order/search-table-model.test.ts:32 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:29 | the category comes from the form copy it is given: search-table-model.ts:44 category constant 'buildings' | category read from another source than the form copy | components/apps/aoe4-build-order/search-table-model.test.ts:32 |
| components/apps/aoe4-build-order/search-table-model.test.ts:31 | search-table-model.ts:44 category constant 'villagers' | - | components/apps/aoe4-build-order/search-table-model.test.ts:31 |
| components/apps/aoe4-build-order/search-table-model.test.ts:32 | search-table-model.ts:44 category constant 'buildings' | category read from another source than the form copy | components/apps/aoe4-build-order/search-table-model.test.ts:32 |
| components/apps/aoe4-build-order/search-table-model.test.ts:35 | search-table-model.ts:46 ages reversed | - | components/apps/aoe4-build-order/search-table-model.test.ts:36 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:35 | the age time as m:ss: search-table-model.ts:46 String(reachedAt) | - | components/apps/aoe4-build-order/search-table-model.test.ts:36 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:35 | in the breakdown order: search-table-model.ts:46 ages reversed | - | components/apps/aoe4-build-order/search-table-model.test.ts:36 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:35 | none when unconstrained: search-table-model.ts:46 a fixed age for every row after the first | - | components/apps/aoe4-build-order/search-table-model.test.ts:37 |
| components/apps/aoe4-build-order/search-table-model.test.ts:36 | search-table-model.ts:46 header Age ${age + 1} | - | components/apps/aoe4-build-order/search-table-model.test.ts:36 |
| components/apps/aoe4-build-order/search-table-model.test.ts:37 | search-table-model.ts:46 a fixed age for every row after the first | - | components/apps/aoe4-build-order/search-table-model.test.ts:37 |
| components/apps/aoe4-build-order/search-table-model.test.ts:42 | search-table-model.ts:55 always `of <budget>` | - | components/apps/aoe4-build-order/search-table-model.test.ts:44 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:42 | of <budget> with a budget: search-table-model.ts:55 never `of` | - | components/apps/aoe4-build-order/search-table-model.test.ts:43 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:42 | omits of while the budget is 0: search-table-model.ts:55 always `of <budget>` | - | components/apps/aoe4-build-order/search-table-model.test.ts:44 |
| components/apps/aoe4-build-order/search-table-model.test.ts:43 | search-table-model.ts:55 never `of` | - | components/apps/aoe4-build-order/search-table-model.test.ts:43 |
| components/apps/aoe4-build-order/search-table-model.test.ts:44 | search-table-model.ts:55 always `of <budget>` | - | components/apps/aoe4-build-order/search-table-model.test.ts:44 |
| components/apps/aoe4-build-order/search-table-model.test.ts:47 | search-table-model.ts:56 reason shown while running | - | components/apps/aoe4-build-order/search-table-model.test.ts:48 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:47 | no stop reason while running: search-table-model.ts:56 reason shown while running | - | components/apps/aoe4-build-order/search-table-model.test.ts:48 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:47 | a different reason for each stoppedBy: search-table-model.ts:56 every value maps to the budget text | - | components/apps/aoe4-build-order/search-table-model.test.ts:51 |
| components/apps/aoe4-build-order/search-table-model.test.ts:48 | search-table-model.ts:56 reason shown while running | - | components/apps/aoe4-build-order/search-table-model.test.ts:48 |
| components/apps/aoe4-build-order/search-table-model.test.ts:50 | search-table-model.ts:30 stopped text '' | - | components/apps/aoe4-build-order/search-table-model.test.ts:50 |
| components/apps/aoe4-build-order/search-table-model.test.ts:51 | search-table-model.ts:56 every value maps to the budget text | - | components/apps/aoe4-build-order/search-table-model.test.ts:51 |
| components/apps/aoe4-build-order/search-table-model.test.ts:52 | search-table-model.ts:28-29 budget and exhausted texts swapped | - | components/apps/aoe4-build-order/search-table-model.test.ts:52 |
| components/apps/aoe4-build-order/search-table-model.test.ts:53 | search-table-model.ts:29 exhausted text changed | - | components/apps/aoe4-build-order/search-table-model.test.ts:53 |
| components/apps/aoe4-build-order/search-table-model.test.ts:54 | search-table-model.ts:30 stopped text changed | - | components/apps/aoe4-build-order/search-table-model.test.ts:54 |
| components/apps/aoe4-build-order/search-table-model.test.ts:61 | search-table-model.ts:57 rejections sorted by count ascending | - | components/apps/aoe4-build-order/search-table-model.test.ts:63 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:61 | counts in the order given: search-table-model.ts:57 rejections sorted by count ascending | - | components/apps/aoe4-build-order/search-table-model.test.ts:63 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:61 | names each kind: search-table-model.ts:33 one shared name for every kind | - | components/apps/aoe4-build-order/search-table-model.test.ts:64 |
| components/apps/aoe4-build-order/search-table-model.test.ts:63 | search-table-model.ts:57 rejections sorted by count ascending | - | components/apps/aoe4-build-order/search-table-model.test.ts:63 |
| components/apps/aoe4-build-order/search-table-model.test.ts:64 | search-table-model.ts:33 one shared name for every kind | - | components/apps/aoe4-build-order/search-table-model.test.ts:64 |
| components/apps/aoe4-build-order/search-table-model.test.ts:67 | search-table-model.ts:58 emptyText null | - | components/apps/aoe4-build-order/search-table-model.test.ts:69 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:67 | exact empty text: search-table-model.ts:12 empty text changed | - | components/apps/aoe4-build-order/search-table-model.test.ts:69 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:67 | the rejection counts: search-table-model.ts:57 no rejections in the empty state | - | components/apps/aoe4-build-order/search-table-model.test.ts:71 |
| claim components/apps/aoe4-build-order/search-table-model.test.ts:67 | no row: search-table-model.ts:59 a placeholder row in the empty state | - | components/apps/aoe4-build-order/search-table-model.test.ts:70 |
| components/apps/aoe4-build-order/search-table-model.test.ts:69 | search-table-model.ts:12 empty text changed | - | components/apps/aoe4-build-order/search-table-model.test.ts:69 |
| components/apps/aoe4-build-order/search-table-model.test.ts:70 | search-table-model.ts:59 a placeholder row in the empty state | - | components/apps/aoe4-build-order/search-table-model.test.ts:70 |
| components/apps/aoe4-build-order/search-table-model.test.ts:71 | search-table-model.ts:57 no rejections in the empty state | - | components/apps/aoe4-build-order/search-table-model.test.ts:71 |
| lib/aoe4-build-order/search/template.test.ts:481 | template.ts:151 `seconds(text) + 1` | - | lib/aoe4-build-order/search/template.test.ts:482 |
| claim lib/aoe4-build-order/search/template.test.ts:481 | the seconds for a time the parser accepts: template.ts:151 `seconds(text) + 1` | - | lib/aoe4-build-order/search/template.test.ts:482 |
| claim lib/aoe4-build-order/search/template.test.ts:481 | equal to parseSearchTemplate for a seconds field and for 60 minutes: template.ts:151 null above 3600 seconds | - | lib/aoe4-build-order/search/template.test.ts:482 |
| lib/aoe4-build-order/search/template.test.ts:482 | template.ts:151 `seconds(text) + 1` | - | lib/aoe4-build-order/search/template.test.ts:482 |
| lib/aoe4-build-order/search/template.test.ts:485 | template.ts:153 catch returns 0 | - | lib/aoe4-build-order/search/template.test.ts:486 |
| claim lib/aoe4-build-order/search/template.test.ts:485 | null for 10:60: template.ts:144 `>= 60` as `> 60` | - | lib/aoe4-build-order/search/template.test.ts:486 |
| claim lib/aoe4-build-order/search/template.test.ts:485 | null for abc: template.ts:151 0 for a text without a colon | - | lib/aoe4-build-order/search/template.test.ts:486 |
| claim lib/aoe4-build-order/search/template.test.ts:485 | null for an empty text: template.ts:151 0 for an empty text | - | lib/aoe4-build-order/search/template.test.ts:486 |
| claim lib/aoe4-build-order/search/template.test.ts:485 | a time the parser rejects with a time issue: template.ts:357 the duration directive accepts a rejected time | - | lib/aoe4-build-order/search/template.test.ts:487 |
| lib/aoe4-build-order/search/template.test.ts:486 | template.ts:153 catch returns 0 | - | lib/aoe4-build-order/search/template.test.ts:486 |
| lib/aoe4-build-order/search/template.test.ts:487 | template.ts:357 the duration directive accepts a rejected time | - | lib/aoe4-build-order/search/template.test.ts:487 |
| components/apps/aoe4-build-order/search-panel.test.ts:57 | search-panel.tsx:65 `line ${issue.line}` | - | components/apps/aoe4-build-order/search-panel.test.ts:60 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:57 | reads line <n>:: search-panel.tsx:65 text without the `line ` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:60 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:57 | n is the body line: search-panel.tsx:65 `line ${issue.line}` | - | components/apps/aoe4-build-order/search-panel.test.ts:60 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:57 | the gutter line is marked: search-panel.tsx:251 data-issue on the wrong line | - | components/apps/aoe4-build-order/search-panel.test.ts:62 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:57 | the textarea is marked: search-panel.tsx:263 aria-invalid dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:63 |
| components/apps/aoe4-build-order/search-panel.test.ts:60 | search-panel.tsx:65 text without the `line ` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:60 |
| components/apps/aoe4-build-order/search-panel.test.ts:61 | search-panel.tsx:249 data-invalid dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:61 |
| components/apps/aoe4-build-order/search-panel.test.ts:62 | search-panel.tsx:251 data-issue on the wrong line | - | components/apps/aoe4-build-order/search-panel.test.ts:62 |
| components/apps/aoe4-build-order/search-panel.test.ts:63 | search-panel.tsx:263 aria-invalid dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:63 |
| components/apps/aoe4-build-order/search-panel.test.ts:66 | search-panel.tsx:65 the raw issue.message | - | components/apps/aoe4-build-order/search-panel.test.ts:70 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:66 | body line number, not the template line: search-panel.tsx:65 `line ${issue.line}` | - | components/apps/aoe4-build-order/search-panel.test.ts:70 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:66 | the message comes from bodyIssueMessage: search-panel.tsx:65 the raw issue.message | - | components/apps/aoe4-build-order/search-panel.test.ts:70 |
| components/apps/aoe4-build-order/search-panel.test.ts:70 | search-panel.tsx:65 the raw issue.message | - | components/apps/aoe4-build-order/search-panel.test.ts:70 |
| components/apps/aoe4-build-order/search-panel.test.ts:73 | search-panel.tsx:138 every text field marked while any field has an issue | - | components/apps/aoe4-build-order/search-panel.test.ts:75 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:73 | only the located field is marked: search-panel.tsx:138 every text field marked while any field has an issue | - | components/apps/aoe4-build-order/search-panel.test.ts:75 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:73 | the entry names the field: search-panel.tsx:35 budget label changed | - | components/apps/aoe4-build-order/search-panel.test.ts:76 |
| components/apps/aoe4-build-order/search-panel.test.ts:75 | search-panel.tsx:138 every text field marked while any field has an issue | - | components/apps/aoe4-build-order/search-panel.test.ts:75 |
| components/apps/aoe4-build-order/search-panel.test.ts:76 | search-panel.tsx:35 budget label changed | - | components/apps/aoe4-build-order/search-panel.test.ts:76 |
| components/apps/aoe4-build-order/search-panel.test.ts:79 | search-panel.tsx:221 every row marked | - | components/apps/aoe4-build-order/search-panel.test.ts:82 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:79 | the row marked is the hole's index: search-panel.tsx:221 marks.holes.has(i + 1) | - | components/apps/aoe4-build-order/search-panel.test.ts:82 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:79 | no other field is marked: search-panel.tsx:221 every row marked | - | components/apps/aoe4-build-order/search-panel.test.ts:82 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:79 | the entry names the hole: search-panel.tsx:72 `Hole ${location.hole}` | - | components/apps/aoe4-build-order/search-panel.test.ts:83 |
| components/apps/aoe4-build-order/search-panel.test.ts:82 | search-panel.tsx:221 marks.holes.has(i + 1) | - | components/apps/aoe4-build-order/search-panel.test.ts:82 |
| components/apps/aoe4-build-order/search-panel.test.ts:83 | search-panel.tsx:72 `Hole ${location.hole}` | - | components/apps/aoe4-build-order/search-panel.test.ts:83 |
| components/apps/aoe4-build-order/search-panel.test.ts:86 | search-panel.tsx:94 a table kept for state issues | - | components/apps/aoe4-build-order/search-panel.test.ts:88 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:86 | no table for the issues state: search-panel.tsx:94 a table kept for state issues | - | components/apps/aoe4-build-order/search-panel.test.ts:88 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:86 | no table for idle: search-panel.tsx:94 a table kept for idle | - | components/apps/aoe4-build-order/search-panel.test.ts:89 |
| components/apps/aoe4-build-order/search-panel.test.ts:88 | search-panel.tsx:94 a table kept for state issues | - | components/apps/aoe4-build-order/search-panel.test.ts:88 |
| components/apps/aoe4-build-order/search-panel.test.ts:89 | search-panel.tsx:94 a table kept for idle | - | components/apps/aoe4-build-order/search-panel.test.ts:89 |
| components/apps/aoe4-build-order/search-panel.test.ts:90 | search-panel.tsx:187 the issue list always rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:90 |
| components/apps/aoe4-build-order/search-panel.test.ts:93 | search-panel.tsx:62 move issues dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:95 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:93 | move issues are listed: search-panel.tsx:62 move issues dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:95 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:93 | beside the run issues: search-panel.tsx:68 run issues only | - | components/apps/aoe4-build-order/search-panel.test.ts:98 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:93 | at their body lines: search-panel.tsx:61 text without the line prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:95 |
| components/apps/aoe4-build-order/search-panel.test.ts:95 | search-panel.tsx:62 move issues dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:95 |
| components/apps/aoe4-build-order/search-panel.test.ts:96 | search-panel.tsx:249 data-invalid dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:96 |
| components/apps/aoe4-build-order/search-panel.test.ts:98 | search-panel.tsx:68 run issues only | - | components/apps/aoe4-build-order/search-panel.test.ts:98 |
| components/apps/aoe4-build-order/search-panel.test.ts:103 | search-panel.tsx:242 move button never disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:104 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:103 | disabled for a body with no #search line: search-panel.tsx:242 move button never disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:104 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:103 | enabled for a body with one: search-panel.tsx:242 move button always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:105 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:103 | an inline #search is not a line: search-panel.tsx:242 disabled unless the body includes `#search` | - | components/apps/aoe4-build-order/search-panel.test.ts:106 |
| components/apps/aoe4-build-order/search-panel.test.ts:104 | search-panel.tsx:242 move button never disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:104 |
| components/apps/aoe4-build-order/search-panel.test.ts:105 | search-panel.tsx:242 move button always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:105 |
| components/apps/aoe4-build-order/search-panel.test.ts:106 | search-panel.tsx:242 disabled unless the body includes `#search` | - | components/apps/aoe4-build-order/search-panel.test.ts:106 |
| components/apps/aoe4-build-order/search-panel.test.ts:109 | search-panel.tsx:20 MAX_HOLES 17 | - | components/apps/aoe4-build-order/search-panel.test.ts:112 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:109 | disabled at 16 rows: search-panel.tsx:20 MAX_HOLES 17 | - | components/apps/aoe4-build-order/search-panel.test.ts:112 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:109 | enabled at 15 rows: search-panel.tsx:20 MAX_HOLES 15 | - | components/apps/aoe4-build-order/search-panel.test.ts:112 |
| components/apps/aoe4-build-order/search-panel.test.ts:111 | search-panel.tsx:209 rows beyond 15 not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:111 |
| components/apps/aoe4-build-order/search-panel.test.ts:112 | search-panel.tsx:20 MAX_HOLES 17 | - | components/apps/aoe4-build-order/search-panel.test.ts:112 |
| components/apps/aoe4-build-order/search-panel.test.ts:115 | search-panel.tsx:290 Apply always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:123 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:115 | Apply and Add to set disabled for the empty state: search-panel.tsx:92 an accepted row assumed for the empty state | - | components/apps/aoe4-build-order/search-panel.test.ts:117 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:115 | disabled for no run: search-panel.tsx:290 Apply enabled while no run is kept | - | components/apps/aoe4-build-order/search-panel.test.ts:120 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:115 | enabled with an accepted row: search-panel.tsx:290 Apply always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:123 |
| components/apps/aoe4-build-order/search-panel.test.ts:117 | search-panel.tsx:92 an accepted row assumed for the empty state | - | components/apps/aoe4-build-order/search-panel.test.ts:117 |
| components/apps/aoe4-build-order/search-panel.test.ts:118 | search-panel.tsx:297 Add to set not disabled for no row | - | components/apps/aoe4-build-order/search-panel.test.ts:118 |
| components/apps/aoe4-build-order/search-panel.test.ts:119 | search-panel.tsx:336 the empty text blanked | - | components/apps/aoe4-build-order/search-panel.test.ts:119 |
| components/apps/aoe4-build-order/search-panel.test.ts:120 | search-panel.tsx:290 Apply enabled while no run is kept | - | components/apps/aoe4-build-order/search-panel.test.ts:120 |
| components/apps/aoe4-build-order/search-panel.test.ts:121 | search-panel.tsx:297 Add to set enabled while no run is kept | - | components/apps/aoe4-build-order/search-panel.test.ts:121 |
| components/apps/aoe4-build-order/search-panel.test.ts:123 | search-panel.tsx:290 Apply always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:123 |
| components/apps/aoe4-build-order/search-panel.test.ts:124 | search-panel.tsx:297 Add to set always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:124 |
| components/apps/aoe4-build-order/search-panel.test.ts:125 | search-panel.tsx:335 the empty text shown for every state | - | components/apps/aoe4-build-order/search-panel.test.ts:125 |
| components/apps/aoe4-build-order/search-panel.test.ts:128 | search-panel.tsx:300 label always 'Add to set' | - | components/apps/aoe4-build-order/search-panel.test.ts:131 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:128 | reads Adding… while in flight: search-panel.tsx:300 label always 'Add to set' | - | components/apps/aoe4-build-order/search-panel.test.ts:131 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:128 | disabled while in flight: search-panel.tsx:297 `addToSet.adding` dropped from disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:132 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:128 | shows the message: search-panel.tsx:196 message never rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:136 |
| components/apps/aoe4-build-order/search-panel.test.ts:131 | search-panel.tsx:300 label always 'Add to set' | - | components/apps/aoe4-build-order/search-panel.test.ts:131 |
| components/apps/aoe4-build-order/search-panel.test.ts:132 | search-panel.tsx:297 `addToSet.adding` dropped from disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:132 |
| components/apps/aoe4-build-order/search-panel.test.ts:134 | search-panel.tsx:300 label always 'Adding…' | - | components/apps/aoe4-build-order/search-panel.test.ts:134 |
| components/apps/aoe4-build-order/search-panel.test.ts:135 | search-panel.tsx:297 Add to set always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:135 |
| components/apps/aoe4-build-order/search-panel.test.ts:136 | search-panel.tsx:196 message never rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:136 |
| components/apps/aoe4-build-order/search-panel.test.ts:139 | search-panel.tsx:281 Run always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:141 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:139 | Stop shows while running: search-panel.tsx:281 Run always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:141 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:139 | Run shows otherwise: search-panel.tsx:281 Stop always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:145 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:139 | Stop only while running: search-panel.tsx:281 Stop also shown when not running | - | components/apps/aoe4-build-order/search-panel.test.ts:146 |
| components/apps/aoe4-build-order/search-panel.test.ts:141 | search-panel.tsx:281 Run always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:141 |
| components/apps/aoe4-build-order/search-panel.test.ts:142 | search-panel.tsx:289 a Run button shown beside Stop | - | components/apps/aoe4-build-order/search-panel.test.ts:142 |
| components/apps/aoe4-build-order/search-panel.test.ts:145 | search-panel.tsx:281 Stop always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:145 |
| components/apps/aoe4-build-order/search-panel.test.ts:146 | search-panel.tsx:289 a Stop button shown beside Run | - | components/apps/aoe4-build-order/search-panel.test.ts:146 |
| components/apps/aoe4-build-order/search-panel.test.ts:152 | search-panel.tsx:104 no `The search failed:` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:155 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:152 | The search failed: <message>: search-panel.tsx:104 no `The search failed:` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:155 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:152 | the could-not-start message unchanged: search-panel.tsx:104 prefix on every message | - | components/apps/aoe4-build-order/search-panel.test.ts:157 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:152 | a kept progress table is still shown: search-panel.tsx:95 failed state keeps no table | - | components/apps/aoe4-build-order/search-panel.test.ts:156 |
| components/apps/aoe4-build-order/search-panel.test.ts:155 | search-panel.tsx:104 no `The search failed:` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:155 |
| components/apps/aoe4-build-order/search-panel.test.ts:156 | search-panel.tsx:95 failed state keeps no table | - | components/apps/aoe4-build-order/search-panel.test.ts:156 |
| components/apps/aoe4-build-order/search-panel.test.ts:157 | search-panel.tsx:104 prefix on every message | - | components/apps/aoe4-build-order/search-panel.test.ts:157 |
| components/apps/aoe4-build-order/search-panel.test.ts:158 | search-panel.tsx:95 a table for a failed state without progress | - | components/apps/aoe4-build-order/search-panel.test.ts:158 |
| components/apps/aoe4-build-order/search-panel.test.ts:161 | search-panel.tsx:318 summary not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:163 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:161 | the summary: search-panel.tsx:318 summary not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:163 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:161 | the stop reason once ended: search-panel.tsx:99 stoppedBy never passed | - | components/apps/aoe4-build-order/search-panel.test.ts:164 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:161 | the rejection counts: search-panel.tsx:326 rejection list not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:165 |
| components/apps/aoe4-build-order/search-panel.test.ts:163 | search-panel.tsx:318 summary not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:163 |
| components/apps/aoe4-build-order/search-panel.test.ts:164 | search-panel.tsx:321 stop reason not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:164 |
| components/apps/aoe4-build-order/search-panel.test.ts:165 | search-panel.tsx:326 rejection list not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:165 |
| components/apps/aoe4-build-order/search-panel.test.ts:166 | search-panel.tsx:314 headers read the live form category | - | components/apps/aoe4-build-order/search-panel.test.ts:166 |
| components/apps/aoe4-build-order/search-panel.test.ts:171 | search-panel.tsx:184-185 hole rows and body swapped | - | components/apps/aoe4-build-order/search-panel.test.ts:200 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:171 | fields in the design order: search-panel.tsx:46 age fields in reverse | - | components/apps/aoe4-build-order/search-panel.test.ts:200 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:171 | hole rows in the design order: search-panel.tsx:216 hole columns reordered | - | components/apps/aoe4-build-order/search-panel.test.ts:200 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:171 | buttons in the design order: search-panel.tsx:290-300 Add to set before Apply | - | components/apps/aoe4-build-order/search-panel.test.ts:200 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:171 | the table last: search-panel.tsx:186-201 table before the controls | - | components/apps/aoe4-build-order/search-panel.test.ts:200 |
| components/apps/aoe4-build-order/search-panel.test.ts:200 | search-panel.tsx:184-185 hole rows and body swapped | - | components/apps/aoe4-build-order/search-panel.test.ts:200 |
| components/apps/aoe4-build-order/search-panel.test.ts:207 | search-panel.tsx:24 new row prepended | - | components/apps/aoe4-build-order/search-panel.test.ts:210 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:207 | appends one empty row: search-panel.tsx:24 a non-empty row | - | components/apps/aoe4-build-order/search-panel.test.ts:210 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:207 | keeps the others in order: search-panel.tsx:24 new row prepended | - | components/apps/aoe4-build-order/search-panel.test.ts:210 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:207 | does not mutate its input: search-panel.tsx:24 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:211 |
| components/apps/aoe4-build-order/search-panel.test.ts:210 | search-panel.tsx:24 new row prepended | - | components/apps/aoe4-build-order/search-panel.test.ts:210 |
| components/apps/aoe4-build-order/search-panel.test.ts:211 | search-panel.tsx:24 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:211 |
| components/apps/aoe4-build-order/search-panel.test.ts:214 | search-panel.tsx:28 keeps the removed row only | - | components/apps/aoe4-build-order/search-panel.test.ts:216 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:214 | removes the row at the index: search-panel.tsx:28 keeps the removed row only | - | components/apps/aoe4-build-order/search-panel.test.ts:216 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:214 | keeps the order of the rest: search-panel.tsx:28 remaining rows reversed | - | components/apps/aoe4-build-order/search-panel.test.ts:216 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:214 | does not mutate its input: search-panel.tsx:28 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:218 |
| components/apps/aoe4-build-order/search-panel.test.ts:216 | search-panel.tsx:28 keeps the removed row only | - | components/apps/aoe4-build-order/search-panel.test.ts:216 |
| components/apps/aoe4-build-order/search-panel.test.ts:217 | search-panel.tsx:28 holes spliced in place | - | components/apps/aoe4-build-order/search-panel.test.ts:217 |
| components/apps/aoe4-build-order/search-panel.test.ts:218 | search-panel.tsx:28 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:218 |

- Ran in the `mutate-sgs-255` scratch (`checkout.sh scratch ... mutate-sgs-255 sgs-255-search-view sgs-255-search-view`), one break at a time from a driver script that replaced the text, ran one test file, printed the failing test-file lines and restored the file; the scratch was removed with `checkout.sh remove`.
- Provisioning in the scratch: `bash .../bin/link-node-modules.sh .` through `run.sh` (node_modules linked from the lockfile-hash cache); no codegen is set in REPO.md. Tests ran as `npx vitest run <test file>` through `run.sh`.
- `tree-record.sh` of the task checkout before the scratch was created (clean tree, nothing listed): `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after (the checkout was clean again, the test edits having been committed in between): `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match. Test edits made in the task checkout while the scratch existed were copied into the scratch by file.
- Rows whose break fails more than one assertion are listed with the assertion of that item; every cell names a line the break reached inside that item's own test.

## Codegen, build, lint

- Codegen: not set in REPO.md.
- Build: `npx next build` passes (whole module).
- Lint: `npx tsc --noEmit` clean; `npm run lint:dup` found 0 clones (at the tip).
- Unit: see Tests run.

## Invariant check

- A1 (game numbers from data): the controller, table model and panel hold no game number; the only literals are the UI limit of 16 hole rows, the Add hole cap the design states, and the default `20:00` taken from `DEFAULT_SEARCH_FORM`.
- A2 (resources never negative): nothing here pays for anything.
- A3 (same inputs, same timings): no clock or random source in the new files; `runId` is a counter.

## Unverified assumptions

None added; the ticket's three stand (`terminate()` stops message delivery; `worker.onerror` fires for a load failure; `window.confirm` exists on Copy). The fakes: `FakeWorker` in `search-run.test.ts` fires `message` and `error` by hand and counts `terminate`.

## Defects fixed in code this ticket adds or changes

- `search-panel.tsx` result table: the empty-state condition had a redundant half (`model.emptyText !== null ||`) that no test could tell from `first === undefined`; reduced to `first === undefined`.
- Test gaps closed: move issues shown beside run issues (previously only the idle case was rendered), Add to set disabled with no run, and test names that claimed more than they checked.

## Out-of-scope findings

- `search-table-model.ts` has an untested branch: an age with `reachedAt === null` reads `not reached`. The ticket's criterion names only times; the branch follows from `SearchCandidate.breakdown.ages` allowing null. Not in this ticket's criteria, left without a test rather than adding a behavior the ticket does not state.

## Verdict
verdict: needs_review
tip: 0e352f93b606bc040214f8ff24ba891c26521651
