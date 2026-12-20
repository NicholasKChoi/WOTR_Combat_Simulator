# SGS-255 implementer report 9

- Ticket: SGS-255 (Search view run controller, table model, panel), risk standard. Rework against `## Re-spec 2`.
- Branch: `sgs-255-search-view`, base `main`
- Tip: `7a563e2f4e0699e3f89fcf24c26343d9611b5fb3`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-255-search-view`
- Own-commit check: the checkout had no `origin/sgs-255-search-view`; no `checkout.sh task` call was made (the checkout was reused at the prior tip `0e352f9`, clean), so the check is skipped.

## Files touched (on top of `0e352f9`)

- `lib/aoe4-build-order/search/template-form.ts`: exports `copySearchForm`; `importSearchDirectives` calls it instead of its inline clone (same results and messages).
- `components/apps/aoe4-build-order/search-run.ts`: `copyForm` dropped, `start` uses `copySearchForm`; the `issues` state carries `form`; the `issues` message gives the run's `template.form`, the `#search`-line path gives a copy taken at that `start`.
- `components/apps/aoe4-build-order/search-panel.tsx`: `listIssues` locates each issue against `run.form` and no longer takes the live form.
- `components/apps/aoe4-build-order/search-run.test.ts`: the `issues` message test and the `#search`-line test check the form copy and that a later change to the passed form (name and a hole name) does not reach it.
- `components/apps/aoe4-build-order/search-panel.test.ts`: `issuesState` takes the run's form; new edit-after-Run test.

## Tests run

- `npx tsc --noEmit` clean; `npx vitest run components/apps/aoe4-build-order lib/aoe4-build-order/search`: 58 files, 1876 tests passed. Full `npm test` not rerun (only these files and `template-form.ts`'s clone line changed, and the run above covers `template-form.test.ts`).
- Invariants encoded: an `issues` state keeps the form the issues were composed from; the panel locates issues against it, so a Name typed after Run does not move a Budget issue onto another field.
- No acceptance spec added or edited.

## Pre-existing tests edited

`search-run.test.ts` and `search-panel.test.ts` are this ticket's own new files, not pre-existing on `main`. Edited: the `gives issues ...` test (now also asserts `form`), the `#search`-line test (asserts `form`), and the `issuesState` helper (adds `form`). No assertion on `main` changed.

## Doc claims

- `lib/aoe4-build-order/search/template-form.ts:copySearchForm`: no comment added. No doc changed.

## Pinned outputs

None.

## Bug ticket

Not a Bug ticket.

## Mutation checks

at 7a563e2f4e0699e3f89fcf24c26343d9611b5fb3 f271c03ea85ff744

| item | break | rejected alternative | failing assertion |
|---|---|---|---|
| components/apps/aoe4-build-order/search-run.test.ts:53 | search-run.ts:44 initial state a stopped state | - | components/apps/aoe4-build-order/search-run.test.ts:54 |
| components/apps/aoe4-build-order/search-run.test.ts:54 | search-run.ts:44 initial state a stopped state | - | components/apps/aoe4-build-order/search-run.test.ts:54 |
| components/apps/aoe4-build-order/search-run.test.ts:57 | search-run.ts:99 templateText: body | - | components/apps/aoe4-build-order/search-run.test.ts:61 |
| claim components/apps/aoe4-build-order/search-run.test.ts:57 | a start posts exactly one request with the composed template text: search-run.ts:99 templateText: body (raw body, no form lines) | - | components/apps/aoe4-build-order/search-run.test.ts:61 |
| claim components/apps/aoe4-build-order/search-run.test.ts:57 | a new runId per start: search-run.ts:99 runId: 1 | - | components/apps/aoe4-build-order/search-run.test.ts:70 |
| claim components/apps/aoe4-build-order/search-run.test.ts:57 | running with an empty progress: search-run.ts:34 EMPTY_PROGRESS evaluated 1 | - | components/apps/aoe4-build-order/search-run.test.ts:62 |
| components/apps/aoe4-build-order/search-run.test.ts:61 | search-run.ts:99 templateText: body; search-run.ts:100 post twice | - | components/apps/aoe4-build-order/search-run.test.ts:61 |
| components/apps/aoe4-build-order/search-run.test.ts:62 | search-run.ts:34 EMPTY_PROGRESS evaluated 1 | - | components/apps/aoe4-build-order/search-run.test.ts:62 |
| components/apps/aoe4-build-order/search-run.test.ts:67 | search-run.ts:51 drop onChange(state) | - | components/apps/aoe4-build-order/search-run.test.ts:67 |
| components/apps/aoe4-build-order/search-run.test.ts:69 | search-run.ts:100 post the request twice when runId > 1 | - | components/apps/aoe4-build-order/search-run.test.ts:69 |
| components/apps/aoe4-build-order/search-run.test.ts:70 | search-run.ts:99 runId: 1 | - | components/apps/aoe4-build-order/search-run.test.ts:70 |
| components/apps/aoe4-build-order/search-run.test.ts:71 | search-run.ts:75 drop end() in start | - | components/apps/aoe4-build-order/search-run.test.ts:71 |
| components/apps/aoe4-build-order/search-run.test.ts:74 | search-run.ts:90 form: form (no copy) | - | components/apps/aoe4-build-order/search-run.test.ts:83 |
| claim components/apps/aoe4-build-order/search-run.test.ts:74 | the form copy is the form as at start: search-run.ts:90 form: form (no copy); also copyForm without holes copy | - | components/apps/aoe4-build-order/search-run.test.ts:83 |
| components/apps/aoe4-build-order/search-run.test.ts:83 | search-run.ts:90 form: form (no copy) | - | components/apps/aoe4-build-order/search-run.test.ts:83 |
| components/apps/aoe4-build-order/search-run.test.ts:86 | search-run.ts:90 `?? 1` instead of `?? 0` | - | components/apps/aoe4-build-order/search-run.test.ts:89 |
| claim components/apps/aoe4-build-order/search-run.test.ts:86 | durationSeconds 0 for an unparsable duration: search-run.ts:90 `?? 1` | - | components/apps/aoe4-build-order/search-run.test.ts:89 |
| components/apps/aoe4-build-order/search-run.test.ts:89 | search-run.ts:90 `?? 1` | - | components/apps/aoe4-build-order/search-run.test.ts:89 |
| components/apps/aoe4-build-order/search-run.test.ts:94 | search-run.ts:63 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:100 |
| claim components/apps/aoe4-build-order/search-run.test.ts:94 | each progress replaces the progress: search-run.ts:63 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:100 |
| components/apps/aoe4-build-order/search-run.test.ts:100 | search-run.ts:63 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:100 |
| components/apps/aoe4-build-order/search-run.test.ts:103 | search-run.ts:68 stoppedBy: 'exhausted' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | done with the progress: search-run.ts:68 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | stoppedBy budget: search-run.ts:68 stoppedBy: 'exhausted' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | stoppedBy exhausted: search-run.ts:68 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| claim components/apps/aoe4-build-order/search-run.test.ts:103 | terminates the worker: search-run.ts:66 skip end() for done | - | components/apps/aoe4-build-order/search-run.test.ts:108 |
| components/apps/aoe4-build-order/search-run.test.ts:107 | search-run.ts:68 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:107 |
| components/apps/aoe4-build-order/search-run.test.ts:108 | search-run.ts:66 skip end() for done | - | components/apps/aoe4-build-order/search-run.test.ts:108 |
| components/apps/aoe4-build-order/search-run.test.ts:111 | search-run.ts:67 formLines: 0 | - | components/apps/aoe4-build-order/search-run.test.ts:119 |
| claim components/apps/aoe4-build-order/search-run.test.ts:111 | the issues: search-run.ts:67 issues: [] | - | components/apps/aoe4-build-order/search-run.test.ts:119 |
| claim components/apps/aoe4-build-order/search-run.test.ts:111 | formLines: search-run.ts:67 formLines: 0 | - | components/apps/aoe4-build-order/search-run.test.ts:119 |
| claim components/apps/aoe4-build-order/search-run.test.ts:111 | terminates the worker: search-run.ts:66 skip end() for issues | - | components/apps/aoe4-build-order/search-run.test.ts:120 |
| components/apps/aoe4-build-order/search-run.test.ts:119 | search-run.ts:67 formLines: 0 | - | components/apps/aoe4-build-order/search-run.test.ts:119 |
| components/apps/aoe4-build-order/search-run.test.ts:120 | search-run.ts:66 skip end() for issues | - | components/apps/aoe4-build-order/search-run.test.ts:120 |
| components/apps/aoe4-build-order/search-run.test.ts:123 | search-run.ts:69 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:130 |
| claim components/apps/aoe4-build-order/search-run.test.ts:123 | the message: search-run.ts:69 message: COULD_NOT_START_MESSAGE | - | components/apps/aoe4-build-order/search-run.test.ts:130 |
| claim components/apps/aoe4-build-order/search-run.test.ts:123 | the last progress: search-run.ts:69 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:130 |
| claim components/apps/aoe4-build-order/search-run.test.ts:123 | the template: search-run.ts:69 template: null | - | components/apps/aoe4-build-order/search-run.test.ts:130 |
| claim components/apps/aoe4-build-order/search-run.test.ts:123 | terminates the worker: search-run.ts:66 skip end() for error | - | components/apps/aoe4-build-order/search-run.test.ts:131 |
| components/apps/aoe4-build-order/search-run.test.ts:130 | search-run.ts:69 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:130 |
| components/apps/aoe4-build-order/search-run.test.ts:131 | search-run.ts:66 skip end() for error | - | components/apps/aoe4-build-order/search-run.test.ts:131 |
| components/apps/aoe4-build-order/search-run.test.ts:134 | search-run.ts:69 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:138 |
| claim components/apps/aoe4-build-order/search-run.test.ts:134 | null progress when the error comes before any progress: search-run.ts:69 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:138 |
| components/apps/aoe4-build-order/search-run.test.ts:138 | search-run.ts:69 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:138 |
| components/apps/aoe4-build-order/search-run.test.ts:141 | search-run.ts:51 onChange({ ...state }) and no onChange for a progress | - | components/apps/aoe4-build-order/search-run.test.ts:147 |
| claim components/apps/aoe4-build-order/search-run.test.ts:141 | a start reaches onChange: search-run.ts:51 drop onChange(state) | - | components/apps/aoe4-build-order/search-run.test.ts:147 |
| claim components/apps/aoe4-build-order/search-run.test.ts:141 | a progress reaches onChange: search-run.ts:63 assign state without set() | - | components/apps/aoe4-build-order/search-run.test.ts:147 |
| claim components/apps/aoe4-build-order/search-run.test.ts:141 | a done reaches onChange: search-run.ts:68 assign state without set() | - | components/apps/aoe4-build-order/search-run.test.ts:147 |
| claim components/apps/aoe4-build-order/search-run.test.ts:141 | with the new state: search-run.ts:51 onChange({ ...state }) | - | components/apps/aoe4-build-order/search-run.test.ts:148 |
| components/apps/aoe4-build-order/search-run.test.ts:147 | search-run.ts:63 assign state without set() | - | components/apps/aoe4-build-order/search-run.test.ts:147 |
| components/apps/aoe4-build-order/search-run.test.ts:148 | search-run.ts:51 onChange({ ...state }) | - | components/apps/aoe4-build-order/search-run.test.ts:148 |
| components/apps/aoe4-build-order/search-run.test.ts:153 | search-run.ts:59 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:163 |
| claim components/apps/aoe4-build-order/search-run.test.ts:153 | messages of a previous run are ignored: search-run.ts:59 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:163 |
| claim components/apps/aoe4-build-order/search-run.test.ts:153 | onerror of a previous run is ignored: search-run.ts:95 drop the `mine.id !== runId` check | - | components/apps/aoe4-build-order/search-run.test.ts:163 |
| claim components/apps/aoe4-build-order/search-run.test.ts:153 | the current worker still reports: search-run.ts:63 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:165 |
| components/apps/aoe4-build-order/search-run.test.ts:163 | search-run.ts:59 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:163 |
| components/apps/aoe4-build-order/search-run.test.ts:165 | search-run.ts:63 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:165 |
| components/apps/aoe4-build-order/search-run.test.ts:168 | search-run.ts:59 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:173 |
| claim components/apps/aoe4-build-order/search-run.test.ts:168 | a message with another runId is ignored even from the current worker: search-run.ts:59 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:173 |
| components/apps/aoe4-build-order/search-run.test.ts:173 | search-run.ts:59 drop the runId check | - | components/apps/aoe4-build-order/search-run.test.ts:173 |
| components/apps/aoe4-build-order/search-run.test.ts:174 | search-run.ts:59 end() before returning on a stale message | - | components/apps/aoe4-build-order/search-run.test.ts:174 |
| components/apps/aoe4-build-order/search-run.test.ts:177 | search-run.ts:113 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:190 |
| claim components/apps/aoe4-build-order/search-run.test.ts:177 | messages after stop are ignored: search-run.ts:108 terminate the worker without clearing run | - | components/apps/aoe4-build-order/search-run.test.ts:182 |
| claim components/apps/aoe4-build-order/search-run.test.ts:177 | messages after dispose are ignored: search-run.ts:113 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:190 |
| claim components/apps/aoe4-build-order/search-run.test.ts:177 | onerror after dispose is ignored: search-run.ts:95 drop the `run === null` check | - | components/apps/aoe4-build-order/search-run.test.ts:190 |
| claim components/apps/aoe4-build-order/search-run.test.ts:177 | a start after dispose does nothing: search-run.ts:73 drop `if (disposed) return` | - | components/apps/aoe4-build-order/search-run.test.ts:191 |
| components/apps/aoe4-build-order/search-run.test.ts:182 | search-run.ts:108 terminate the worker without clearing run | - | components/apps/aoe4-build-order/search-run.test.ts:182 |
| components/apps/aoe4-build-order/search-run.test.ts:190 | search-run.ts:113 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:190 |
| components/apps/aoe4-build-order/search-run.test.ts:191 | search-run.ts:73 drop `if (disposed) return` | - | components/apps/aoe4-build-order/search-run.test.ts:191 |
| components/apps/aoe4-build-order/search-run.test.ts:196 | search-run.ts:109 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:201 |
| claim components/apps/aoe4-build-order/search-run.test.ts:196 | terminates the worker: search-run.ts:108 drop end() in stop | - | components/apps/aoe4-build-order/search-run.test.ts:202 |
| claim components/apps/aoe4-build-order/search-run.test.ts:196 | state stopped with the last progress: search-run.ts:109 progress: EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:201 |
| claim components/apps/aoe4-build-order/search-run.test.ts:196 | stoppedBy stopped: search-run.ts:109 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:201 |
| components/apps/aoe4-build-order/search-run.test.ts:201 | search-run.ts:109 stoppedBy: 'budget' | - | components/apps/aoe4-build-order/search-run.test.ts:201 |
| components/apps/aoe4-build-order/search-run.test.ts:202 | search-run.ts:108 drop end() in stop | - | components/apps/aoe4-build-order/search-run.test.ts:202 |
| components/apps/aoe4-build-order/search-run.test.ts:205 | search-run.ts:107 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:218 |
| claim components/apps/aoe4-build-order/search-run.test.ts:205 | stop leaves the state unchanged (done, issues, stopped, idle rows): search-run.ts:107 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:218 |
| claim components/apps/aoe4-build-order/search-run.test.ts:205 | stop makes no onChange call: search-run.ts:107 call set(state) when not running | - | components/apps/aoe4-build-order/search-run.test.ts:219 |
| components/apps/aoe4-build-order/search-run.test.ts:218 | search-run.ts:107 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:218 |
| components/apps/aoe4-build-order/search-run.test.ts:219 | search-run.ts:107 call set(state) when not running | - | components/apps/aoe4-build-order/search-run.test.ts:219 |
| components/apps/aoe4-build-order/search-run.test.ts:222 | search-run.ts:113 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:226 |
| claim components/apps/aoe4-build-order/search-run.test.ts:222 | dispose terminates a running worker: search-run.ts:113 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:226 |
| components/apps/aoe4-build-order/search-run.test.ts:226 | search-run.ts:113 drop end() in dispose | - | components/apps/aoe4-build-order/search-run.test.ts:226 |
| components/apps/aoe4-build-order/search-run.test.ts:240 | search-run.ts:87 progress and template kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:245 |
| claim components/apps/aoe4-build-order/search-run.test.ts:240 | failed with the could-not-start message: search-run.ts:87 message: 'x' | - | components/apps/aoe4-build-order/search-run.test.ts:245 |
| claim components/apps/aoe4-build-order/search-run.test.ts:240 | progress null even after an earlier progress: search-run.ts:87 progress kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:245 |
| claim components/apps/aoe4-build-order/search-run.test.ts:240 | template null: search-run.ts:87 template kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:245 |
| components/apps/aoe4-build-order/search-run.test.ts:245 | search-run.ts:87 progress kept from the earlier state | - | components/apps/aoe4-build-order/search-run.test.ts:245 |
| components/apps/aoe4-build-order/search-run.test.ts:246 | search-run.ts:75 drop end() in start | - | components/apps/aoe4-build-order/search-run.test.ts:246 |
| components/apps/aoe4-build-order/search-run.test.ts:248 | search-run.ts:107 drop the running guard | - | components/apps/aoe4-build-order/search-run.test.ts:248 |
| components/apps/aoe4-build-order/search-run.test.ts:251 | search-run.ts:97 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:256 |
| claim components/apps/aoe4-build-order/search-run.test.ts:251 | the last progress is kept: search-run.ts:97 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:256 |
| claim components/apps/aoe4-build-order/search-run.test.ts:251 | the template is kept: search-run.ts:97 template: null | - | components/apps/aoe4-build-order/search-run.test.ts:256 |
| claim components/apps/aoe4-build-order/search-run.test.ts:251 | the worker is terminated: search-run.ts:96 `run = null` instead of end() | - | components/apps/aoe4-build-order/search-run.test.ts:257 |
| components/apps/aoe4-build-order/search-run.test.ts:256 | search-run.ts:97 progress: null | - | components/apps/aoe4-build-order/search-run.test.ts:256 |
| components/apps/aoe4-build-order/search-run.test.ts:257 | search-run.ts:96 `run = null` instead of end() | - | components/apps/aoe4-build-order/search-run.test.ts:257 |
| components/apps/aoe4-build-order/search-run.test.ts:260 | search-run.ts:97 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:264 |
| claim components/apps/aoe4-build-order/search-run.test.ts:260 | null progress on onerror before any progress: search-run.ts:97 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:264 |
| components/apps/aoe4-build-order/search-run.test.ts:264 | search-run.ts:97 progress: mine.received ?? EMPTY_PROGRESS | - | components/apps/aoe4-build-order/search-run.test.ts:264 |
| components/apps/aoe4-build-order/search-run.test.ts:271 | search-run.ts:77 only the first directive | - | components/apps/aoe4-build-order/search-run.test.ts:279 |
| claim components/apps/aoe4-build-order/search-run.test.ts:271 | one directive issue per #search body line: search-run.ts:77 only the first directive | - | components/apps/aoe4-build-order/search-run.test.ts:279 |
| claim components/apps/aoe4-build-order/search-run.test.ts:271 | at the template line (formLines + body line): search-run.ts:79 line: body line only | - | components/apps/aoe4-build-order/search-run.test.ts:279 |
| claim components/apps/aoe4-build-order/search-run.test.ts:271 | no worker is created: search-run.ts:76 call deps.createWorker() before the directive check | - | components/apps/aoe4-build-order/search-run.test.ts:289 |
| components/apps/aoe4-build-order/search-run.test.ts:279 | search-run.ts:77 only the first directive | - | components/apps/aoe4-build-order/search-run.test.ts:279 |
| components/apps/aoe4-build-order/search-run.test.ts:288 | search-run.ts:12 message text changed | - | components/apps/aoe4-build-order/search-run.test.ts:288 |
| components/apps/aoe4-build-order/search-run.test.ts:289 | search-run.ts:76 call deps.createWorker() before the directive check | - | components/apps/aoe4-build-order/search-run.test.ts:289 |
| components/apps/aoe4-build-order/search-run.test.ts:291 | template-form.ts:206 body line + 1 | - | components/apps/aoe4-build-order/search-run.test.ts:291 |
| components/apps/aoe4-build-order/search-run.test.ts:297 | search-run.ts:74-77 bump runId and end() after the directive path, handle() without the run null check | - | components/apps/aoe4-build-order/search-run.test.ts:310 |
| claim components/apps/aoe4-build-order/search-run.test.ts:297 | the running worker is terminated: search-run.ts:74-77 bump runId and end() after the directive path | - | components/apps/aoe4-build-order/search-run.test.ts:305 |
| claim components/apps/aoe4-build-order/search-run.test.ts:297 | its messages are ignored afterwards: search-run.ts:74-77 bump runId after the directive path, handle() without the run null check | - | components/apps/aoe4-build-order/search-run.test.ts:310 |
| claim components/apps/aoe4-build-order/search-run.test.ts:297 | its onerror is ignored afterwards: search-run.ts:95 drop the onerror guard | - | components/apps/aoe4-build-order/search-run.test.ts:310 |
| components/apps/aoe4-build-order/search-run.test.ts:304 | search-run.ts:77 directives = [] | - | components/apps/aoe4-build-order/search-run.test.ts:304 |
| components/apps/aoe4-build-order/search-run.test.ts:305 | search-run.ts:74-77 bump runId and end() after the directive path | - | components/apps/aoe4-build-order/search-run.test.ts:305 |
| components/apps/aoe4-build-order/search-run.test.ts:310 | search-run.ts:74 bump runId after the directive path, handle() without the run null check | - | components/apps/aoe4-build-order/search-run.test.ts:310 |
| components/apps/aoe4-build-order/search-run.test.ts:311 | search-run.ts:76 call deps.createWorker() before the directive check | - | components/apps/aoe4-build-order/search-run.test.ts:311 |
| components/apps/aoe4-build-order/search-run.test.ts:316 | search-run.ts:3 BEST_ROWS = 3 | - | components/apps/aoe4-build-order/search-run.test.ts:317 |
| claim components/apps/aoe4-build-order/search-run.test.ts:316 | BEST_ROWS is the protocol constant: search-run.ts:3 BEST_ROWS = 3 | - | components/apps/aoe4-build-order/search-run.test.ts:317 |
| components/apps/aoe4-build-order/search-run.test.ts:317 | search-run.ts:3 BEST_ROWS = 3 | - | components/apps/aoe4-build-order/search-run.test.ts:317 |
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
| components/apps/aoe4-build-order/search-panel.test.ts:88 | search-panel.tsx:221 every row marked | - | components/apps/aoe4-build-order/search-panel.test.ts:91 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:88 | the row marked is the hole's index: search-panel.tsx:221 marks.holes.has(i + 1) | - | components/apps/aoe4-build-order/search-panel.test.ts:91 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:88 | no other field is marked: search-panel.tsx:221 every row marked | - | components/apps/aoe4-build-order/search-panel.test.ts:91 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:88 | the entry names the hole: search-panel.tsx:72 `Hole ${location.hole}` | - | components/apps/aoe4-build-order/search-panel.test.ts:92 |
| components/apps/aoe4-build-order/search-panel.test.ts:91 | search-panel.tsx:221 marks.holes.has(i + 1) | - | components/apps/aoe4-build-order/search-panel.test.ts:91 |
| components/apps/aoe4-build-order/search-panel.test.ts:92 | search-panel.tsx:72 `Hole ${location.hole}` | - | components/apps/aoe4-build-order/search-panel.test.ts:92 |
| components/apps/aoe4-build-order/search-panel.test.ts:95 | search-panel.tsx:94 a table kept for state issues | - | components/apps/aoe4-build-order/search-panel.test.ts:97 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:95 | no table for the issues state: search-panel.tsx:94 a table kept for state issues | - | components/apps/aoe4-build-order/search-panel.test.ts:97 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:95 | no table for idle: search-panel.tsx:94 a table kept for idle | - | components/apps/aoe4-build-order/search-panel.test.ts:98 |
| components/apps/aoe4-build-order/search-panel.test.ts:97 | search-panel.tsx:94 a table kept for state issues | - | components/apps/aoe4-build-order/search-panel.test.ts:97 |
| components/apps/aoe4-build-order/search-panel.test.ts:98 | search-panel.tsx:94 a table kept for idle | - | components/apps/aoe4-build-order/search-panel.test.ts:98 |
| components/apps/aoe4-build-order/search-panel.test.ts:99 | search-panel.tsx:187 the issue list always rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:99 |
| components/apps/aoe4-build-order/search-panel.test.ts:102 | search-panel.tsx:62 move issues dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:104 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:102 | move issues are listed: search-panel.tsx:62 move issues dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:104 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:102 | beside the run issues: search-panel.tsx:68 run issues only | - | components/apps/aoe4-build-order/search-panel.test.ts:107 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:102 | at their body lines: search-panel.tsx:61 text without the line prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:104 |
| components/apps/aoe4-build-order/search-panel.test.ts:104 | search-panel.tsx:62 move issues dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:104 |
| components/apps/aoe4-build-order/search-panel.test.ts:105 | search-panel.tsx:249 data-invalid dropped | - | components/apps/aoe4-build-order/search-panel.test.ts:105 |
| components/apps/aoe4-build-order/search-panel.test.ts:107 | search-panel.tsx:68 run issues only | - | components/apps/aoe4-build-order/search-panel.test.ts:107 |
| components/apps/aoe4-build-order/search-panel.test.ts:112 | search-panel.tsx:242 move button never disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:113 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:112 | disabled for a body with no #search line: search-panel.tsx:242 move button never disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:113 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:112 | enabled for a body with one: search-panel.tsx:242 move button always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:114 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:112 | an inline #search is not a line: search-panel.tsx:242 disabled unless the body includes `#search` | - | components/apps/aoe4-build-order/search-panel.test.ts:115 |
| components/apps/aoe4-build-order/search-panel.test.ts:113 | search-panel.tsx:242 move button never disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:113 |
| components/apps/aoe4-build-order/search-panel.test.ts:114 | search-panel.tsx:242 move button always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:114 |
| components/apps/aoe4-build-order/search-panel.test.ts:115 | search-panel.tsx:242 disabled unless the body includes `#search` | - | components/apps/aoe4-build-order/search-panel.test.ts:115 |
| components/apps/aoe4-build-order/search-panel.test.ts:118 | search-panel.tsx:20 MAX_HOLES 17 | - | components/apps/aoe4-build-order/search-panel.test.ts:121 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:118 | disabled at 16 rows: search-panel.tsx:20 MAX_HOLES 17 | - | components/apps/aoe4-build-order/search-panel.test.ts:121 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:118 | enabled at 15 rows: search-panel.tsx:20 MAX_HOLES 15 | - | components/apps/aoe4-build-order/search-panel.test.ts:121 |
| components/apps/aoe4-build-order/search-panel.test.ts:120 | search-panel.tsx:209 rows beyond 15 not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:120 |
| components/apps/aoe4-build-order/search-panel.test.ts:121 | search-panel.tsx:20 MAX_HOLES 17 | - | components/apps/aoe4-build-order/search-panel.test.ts:121 |
| components/apps/aoe4-build-order/search-panel.test.ts:124 | search-panel.tsx:290 Apply always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:132 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:124 | Apply and Add to set disabled for the empty state: search-panel.tsx:92 an accepted row assumed for the empty state | - | components/apps/aoe4-build-order/search-panel.test.ts:126 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:124 | disabled for no run: search-panel.tsx:290 Apply enabled while no run is kept | - | components/apps/aoe4-build-order/search-panel.test.ts:129 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:124 | enabled with an accepted row: search-panel.tsx:290 Apply always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:132 |
| components/apps/aoe4-build-order/search-panel.test.ts:126 | search-panel.tsx:92 an accepted row assumed for the empty state | - | components/apps/aoe4-build-order/search-panel.test.ts:126 |
| components/apps/aoe4-build-order/search-panel.test.ts:127 | search-panel.tsx:297 Add to set not disabled for no row | - | components/apps/aoe4-build-order/search-panel.test.ts:127 |
| components/apps/aoe4-build-order/search-panel.test.ts:128 | search-panel.tsx:336 the empty text blanked | - | components/apps/aoe4-build-order/search-panel.test.ts:128 |
| components/apps/aoe4-build-order/search-panel.test.ts:129 | search-panel.tsx:290 Apply enabled while no run is kept | - | components/apps/aoe4-build-order/search-panel.test.ts:129 |
| components/apps/aoe4-build-order/search-panel.test.ts:130 | search-panel.tsx:297 Add to set enabled while no run is kept | - | components/apps/aoe4-build-order/search-panel.test.ts:130 |
| components/apps/aoe4-build-order/search-panel.test.ts:132 | search-panel.tsx:290 Apply always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:132 |
| components/apps/aoe4-build-order/search-panel.test.ts:133 | search-panel.tsx:297 Add to set always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:133 |
| components/apps/aoe4-build-order/search-panel.test.ts:134 | search-panel.tsx:335 the empty text shown for every state | - | components/apps/aoe4-build-order/search-panel.test.ts:134 |
| components/apps/aoe4-build-order/search-panel.test.ts:137 | search-panel.tsx:300 label always 'Add to set' | - | components/apps/aoe4-build-order/search-panel.test.ts:140 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:137 | reads Adding… while in flight: search-panel.tsx:300 label always 'Add to set' | - | components/apps/aoe4-build-order/search-panel.test.ts:140 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:137 | disabled while in flight: search-panel.tsx:297 `addToSet.adding` dropped from disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:141 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:137 | shows the message: search-panel.tsx:196 message never rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:145 |
| components/apps/aoe4-build-order/search-panel.test.ts:140 | search-panel.tsx:300 label always 'Add to set' | - | components/apps/aoe4-build-order/search-panel.test.ts:140 |
| components/apps/aoe4-build-order/search-panel.test.ts:141 | search-panel.tsx:297 `addToSet.adding` dropped from disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:141 |
| components/apps/aoe4-build-order/search-panel.test.ts:143 | search-panel.tsx:300 label always 'Adding…' | - | components/apps/aoe4-build-order/search-panel.test.ts:143 |
| components/apps/aoe4-build-order/search-panel.test.ts:144 | search-panel.tsx:297 Add to set always disabled | - | components/apps/aoe4-build-order/search-panel.test.ts:144 |
| components/apps/aoe4-build-order/search-panel.test.ts:145 | search-panel.tsx:196 message never rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:145 |
| components/apps/aoe4-build-order/search-panel.test.ts:148 | search-panel.tsx:281 Run always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:150 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:148 | Stop shows while running: search-panel.tsx:281 Run always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:150 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:148 | Run shows otherwise: search-panel.tsx:281 Stop always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:154 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:148 | Stop only while running: search-panel.tsx:281 Stop also shown when not running | - | components/apps/aoe4-build-order/search-panel.test.ts:155 |
| components/apps/aoe4-build-order/search-panel.test.ts:150 | search-panel.tsx:281 Run always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:150 |
| components/apps/aoe4-build-order/search-panel.test.ts:151 | search-panel.tsx:289 a Run button shown beside Stop | - | components/apps/aoe4-build-order/search-panel.test.ts:151 |
| components/apps/aoe4-build-order/search-panel.test.ts:154 | search-panel.tsx:281 Stop always shown | - | components/apps/aoe4-build-order/search-panel.test.ts:154 |
| components/apps/aoe4-build-order/search-panel.test.ts:155 | search-panel.tsx:289 a Stop button shown beside Run | - | components/apps/aoe4-build-order/search-panel.test.ts:155 |
| components/apps/aoe4-build-order/search-panel.test.ts:161 | search-panel.tsx:104 no `The search failed:` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:164 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:161 | The search failed: <message>: search-panel.tsx:104 no `The search failed:` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:164 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:161 | the could-not-start message unchanged: search-panel.tsx:104 prefix on every message | - | components/apps/aoe4-build-order/search-panel.test.ts:166 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:161 | a kept progress table is still shown: search-panel.tsx:95 failed state keeps no table | - | components/apps/aoe4-build-order/search-panel.test.ts:165 |
| components/apps/aoe4-build-order/search-panel.test.ts:164 | search-panel.tsx:104 no `The search failed:` prefix | - | components/apps/aoe4-build-order/search-panel.test.ts:164 |
| components/apps/aoe4-build-order/search-panel.test.ts:165 | search-panel.tsx:95 failed state keeps no table | - | components/apps/aoe4-build-order/search-panel.test.ts:165 |
| components/apps/aoe4-build-order/search-panel.test.ts:166 | search-panel.tsx:104 prefix on every message | - | components/apps/aoe4-build-order/search-panel.test.ts:166 |
| components/apps/aoe4-build-order/search-panel.test.ts:167 | search-panel.tsx:95 a table for a failed state without progress | - | components/apps/aoe4-build-order/search-panel.test.ts:167 |
| components/apps/aoe4-build-order/search-panel.test.ts:170 | search-panel.tsx:318 summary not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:172 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:170 | the summary: search-panel.tsx:318 summary not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:172 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:170 | the stop reason once ended: search-panel.tsx:99 stoppedBy never passed | - | components/apps/aoe4-build-order/search-panel.test.ts:173 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:170 | the rejection counts: search-panel.tsx:326 rejection list not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:174 |
| components/apps/aoe4-build-order/search-panel.test.ts:172 | search-panel.tsx:318 summary not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:172 |
| components/apps/aoe4-build-order/search-panel.test.ts:173 | search-panel.tsx:321 stop reason not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:173 |
| components/apps/aoe4-build-order/search-panel.test.ts:174 | search-panel.tsx:326 rejection list not rendered | - | components/apps/aoe4-build-order/search-panel.test.ts:174 |
| components/apps/aoe4-build-order/search-panel.test.ts:175 | search-panel.tsx:314 headers read the live form category | - | components/apps/aoe4-build-order/search-panel.test.ts:175 |
| components/apps/aoe4-build-order/search-panel.test.ts:180 | search-panel.tsx:184-185 hole rows and body swapped | - | components/apps/aoe4-build-order/search-panel.test.ts:209 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:180 | fields in the design order: search-panel.tsx:46 age fields in reverse | - | components/apps/aoe4-build-order/search-panel.test.ts:209 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:180 | hole rows in the design order: search-panel.tsx:216 hole columns reordered | - | components/apps/aoe4-build-order/search-panel.test.ts:209 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:180 | buttons in the design order: search-panel.tsx:290-300 Add to set before Apply | - | components/apps/aoe4-build-order/search-panel.test.ts:209 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:180 | the table last: search-panel.tsx:186-201 table before the controls | - | components/apps/aoe4-build-order/search-panel.test.ts:209 |
| components/apps/aoe4-build-order/search-panel.test.ts:209 | search-panel.tsx:184-185 hole rows and body swapped | - | components/apps/aoe4-build-order/search-panel.test.ts:209 |
| components/apps/aoe4-build-order/search-panel.test.ts:216 | search-panel.tsx:24 new row prepended | - | components/apps/aoe4-build-order/search-panel.test.ts:219 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:216 | appends one empty row: search-panel.tsx:24 a non-empty row | - | components/apps/aoe4-build-order/search-panel.test.ts:219 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:216 | keeps the others in order: search-panel.tsx:24 new row prepended | - | components/apps/aoe4-build-order/search-panel.test.ts:219 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:216 | does not mutate its input: search-panel.tsx:24 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:220 |
| components/apps/aoe4-build-order/search-panel.test.ts:219 | search-panel.tsx:24 new row prepended | - | components/apps/aoe4-build-order/search-panel.test.ts:219 |
| components/apps/aoe4-build-order/search-panel.test.ts:220 | search-panel.tsx:24 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:220 |
| components/apps/aoe4-build-order/search-panel.test.ts:223 | search-panel.tsx:28 keeps the removed row only | - | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 | removes the row at the index: search-panel.tsx:28 keeps the removed row only | - | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 | keeps the order of the rest: search-panel.tsx:28 remaining rows reversed | - | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:223 | does not mutate its input: search-panel.tsx:28 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:227 |
| components/apps/aoe4-build-order/search-panel.test.ts:225 | search-panel.tsx:28 keeps the removed row only | - | components/apps/aoe4-build-order/search-panel.test.ts:225 |
| components/apps/aoe4-build-order/search-panel.test.ts:226 | search-panel.tsx:28 holes spliced in place | - | components/apps/aoe4-build-order/search-panel.test.ts:226 |
| components/apps/aoe4-build-order/search-panel.test.ts:227 | search-panel.tsx:28 form.name assigned | - | components/apps/aoe4-build-order/search-panel.test.ts:227 |
| claim components/apps/aoe4-build-order/search-run.test.ts:111 | the form at start (copy, not the live object): search-run.ts:90 template.form uncopied (`form` for `copySearchForm(form)`); also search-run.ts:67 issues form replaced by a default form | - | components/apps/aoe4-build-order/search-run.test.ts:119 |
| components/apps/aoe4-build-order/search-run.test.ts:279 | search-run.ts:77 `#search`-line path stores the passed form uncopied | - | components/apps/aoe4-build-order/search-run.test.ts:279 |
| components/apps/aoe4-build-order/search-panel.test.ts:79 | search-panel.tsx:64 locates against the live form (`form` for `run.form`) | live form | components/apps/aoe4-build-order/search-panel.test.ts:84 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:79 | the issue stays on the run's field: search-panel.tsx:64 locates against the live form | live form | components/apps/aoe4-build-order/search-panel.test.ts:84 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:79 | after a form edit that adds a line above it: template-form.ts name writes no form line (the edit then adds nothing) | - | components/apps/aoe4-build-order/search-panel.test.ts:82 |
| components/apps/aoe4-build-order/search-panel.test.ts:82 | template-form.ts:64 name writes no form line | - | components/apps/aoe4-build-order/search-panel.test.ts:82 |
| components/apps/aoe4-build-order/search-panel.test.ts:84 | search-panel.tsx:64 locates against the live form | live form | components/apps/aoe4-build-order/search-panel.test.ts:84 |
| components/apps/aoe4-build-order/search-panel.test.ts:85 | search-panel.tsx:77 marksOf marks Seed instead of Budget | - | components/apps/aoe4-build-order/search-panel.test.ts:85 |

- The table is the implementer-5 table with `file:line` references remapped to this tip (line numbers in the test files and in `search-run.ts` moved with this pass's edits; no assertion those rows name changed except the `issues` ones), plus the new rows at its end. The breaks of this pass ran in the `mutate-255` scratch (`checkout.sh scratch ... mutate-255 sgs-255-search-view sgs-255-search-view`), one at a time from a driver script that replaced the text, ran `search-panel.test.ts` and `search-run.test.ts`, printed the failing test-file lines and restored the file; the scratch was removed with `checkout.sh remove`. Earlier rows keep their earlier break and failing assertion: no production line they break changed in this pass.
- Provisioning in the scratch: `bash .../bin/link-node-modules.sh .` through `run.sh`; no codegen is set in REPO.md.
- `tree-record.sh` of the task checkout before the scratch was created (clean tree, nothing listed): `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.
- Every cell names a line the break reached inside that item's own test.

## Codegen, build, lint

- Codegen: none set. `npx tsc --noEmit`: clean. `npm run lint:dup`: 0 clones. `npx next build`: passes.

## Invariant check

A1, A2, A3 upheld: no game number, no spend, no clock or random source added.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `search-run.ts` / `search-panel.tsx`: the panel located an `issues` state's issues against the live form, so a Name typed after Run moved a Budget issue onto another field. The state now carries the run's form copy and the panel uses it. Tests: `search-panel.test.ts:79`, `search-run.test.ts:111`, `search-run.test.ts:271`.

## Out-of-scope findings

- While writing a scratch driver I overwrote an existing untracked file `$FACTORY_DIR/worktrees/mutate-run.sh` (22 bytes now, `echo skip`) with the Write tool, before reading it. Its previous contents are lost. It is a leftover, ignored by the state repo and not part of any checkout; tell the owner if it mattered.

## Verdict
verdict: needs_review
tip: 7a563e2f4e0699e3f89fcf24c26343d9611b5fb3
