# SGS-277 acceptance-test report 11

Branch `sgs-277-search-template-storage`, tip `0bad9f9cab0193428a0ffb6f8b2334bc894c16b4`. No commit made.

## Tests written

None. The implementer's spec files already cover every ticket criterion that is observable through the browser, so I wrote no duplicate:

- `acceptance/aoe4-page-search.spec.ts`, `the saved template` (9 cases): two rows, body and budget survive a reload; a second change restarts the wait (with `page.clock`); nothing stored on mount; reload with another build seeds from that build; corrupt JSON; half-filled row, cleared budget, duplicate name and empty row; nameless and space-name rows; Copy build into the template; throwing `localStorage`.
- `components/apps/aoe4-build-order/search-template-storage.test.ts`: round trip, stored shape, the null cases, and the no-throw writes.

## Run

The harness ran in the task checkout. `commands.acceptanceSetup` came first in one `run-command.py` command, then `npx playwright test acceptance/aoe4-page-search.spec.ts`.

- Acceptance: 36 passed, 0 failed. That is the whole Search spec, the 9 new cases plus the 27 existing ones.
- Unit: `search-template-storage.test.ts` and `search-panel.test.ts`, 47 passed.
- Lint: `npx tsc --noEmit && npm run lint:dup` ran clean.

Skipped tests: none.

## Mutation checks

These ran in the `mutate-277` scratch checkout, provisioned with `link-node-modules.sh` and `npm run acceptance:setup` through `run-command.py`. Each break was reset with `git checkout -- .` and `git diff --exit-code`. The scratch was then removed.

`tree-record.py` on the task checkout before the scratch and after its removal gave the same output: empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.

I added no tests, so this verifies the implementer's cases.

| Break | Test that failed | Failing assertion |
|---|---|---|
| `search-panel.tsx` write effect: dropped the `seen` unchanged-state guard, so it writes on mount | "opening Search and changing nothing stores nothing"; "after opening Search with no edits, a reload with another build selected..." | stored entry not null; body not the other build's text |
| `search-panel.tsx` write effect: dropped `return () => clearTimeout(timer)`, so the wait is not restarted | "a second change inside the wait restarts it..." | text stored before the quiet wait ended |
| `search-panel.tsx` write call: stored `body` instead of `composeSearchTemplate(form, body).text` | two-rows case, half-filled and cleared budget case, nameless-row case | rows and budget did not come back |
| `search-panel.tsx` `initialTemplate`: ignored the stored text, so the panel always seeds from the editor | four reload cases: two-rows, half-filled and cleared budget, nameless-row, Copy build | restored body or rows did not match |
| `search-panel.tsx` `SearchPanel`: read `window.localStorage` directly instead of `browserStorage()` | "a browser whose localStorage throws..." | Search body not visible |
| `search-template-storage.ts` `readSearchTemplate`: rethrew the `SyntaxError` | "a stored value that is not a template record..." | Search body not visible |
| `search-panel.tsx` `TEMPLATE_WRITE_DELAY_MS`: 500 changed to 100, the rejected shorter wait | "a second change inside the wait restarts it..." | stored text present before the wait after the second change ended |

I did not mutate the unit rows for `readSearchTemplate`, since I added none.

## Criteria not expressed

- Criterion 2 lists JSON that is a number or an array as null cases, and the unit test covers only JSON `null`. A number or array destructures to `version` undefined and is read as null by the same check the missing-version row already breaks. A row for them would add no failing break, so I added none.
- The docs criterion is for review to read against the code. It is not a browser test.

## Verdict

verdict: PASS
tip: 0bad9f9cab0193428a0ffb6f8b2334bc894c16b4
