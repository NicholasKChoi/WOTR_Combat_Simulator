# SGS-261 acceptance-test report (20)

Branch `sgs-261-page-civ-picker`, tip under test and tip after my work `e238161019aeff8c5f3fe3ec79aed251cb7ee3da`. No test commit made. Harness ran: Playwright (Chromium) through `run.sh`, with `link-node-modules.sh . && npm run acceptance:setup` first in the same command.

## Tests written

None. The diff already adds `acceptance/aoe4-civ-select.spec.ts` (full-size case, label directly above its control), and the ticket (respec 3) leaves the behavior cases (choosing a civ, disabled states, sets, saves) to SGS-263's `acceptance/aoe4-civ.spec.ts`. The unit criteria are covered by the implementer's unit tests. Writing page-behavior specs here would duplicate SGS-263, so I wrote none.

## Results

- `aoe4-civ-select`, `aoe4-split-scroll` (including the re-baselined `hovering the last step annotation shades a chart that is on screen`), `aoe4-split-tab-order`, `aoe4-min-width`, `aoe4-data-patch`, `aoe4-auto-run`: 62 passed, 0 failed, 0 skipped.
- `aoe4-build-sets`, `aoe4-my-builds`: 130 passed, 0 failed, 0 skipped.
- Unit tests of `components/apps/aoe4-build-order` and `lib/aoe4-build-order/civ-catalog.test.ts`: 53 files, 1502 passed.
- Skipped tests: none.

## Mutation checks (judging the existing civ-select spec)

Run in scratch `mutate-261b` (branch tip, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`), each break reset with `git checkout -- <file>` and `git diff --exit-code`.

| Break | Assertion it failed |
|---|---|
| `civ-select.tsx:26` add `form-select-sm` to the select (rejected alternative: the shrunk select) | `civ.fontSize` expected `18px`, received `15.75px` |
| `civ-select.tsx:25` label gets `marginBottom: 30` (label detached from control) | `gap` of `civ-select` expected <= 8, received 30 |

The spec's height, font-size and gap assertions are each reached by a break. The `labelAbove`, `underLabel` and `inBar` assertions were not individually broken; they are the implementer's and are not added or changed by me.

Tree record of the task checkout before the scratch and after removing it: no status listing (clean), hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; they match.

## Lint

No files written, so no lint run needed.

## Failures

None. The earlier impl-defect (run bar wrapping at 1280x800) is superseded by respec 2 and the spec is re-baselined.

Criteria not expressible in this harness: none; behavior cases belong to SGS-263 by ticket.

## Verdict
verdict: PASS
tip: e238161019aeff8c5f3fe3ec79aed251cb7ee3da
