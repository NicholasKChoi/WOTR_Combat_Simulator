# SGS-279 acceptance-test 9

Branch sgs-279-search-line-marks, tip 1dd037607bef94e1574309c4873efadbf190d27f, task checkout reused (clean, no recreation needed).

## Tests written

None. The diff already adds `acceptance/aoe4-page-search.spec.ts` cases (search marks after Apply, after Add to set, on adjacent lines) covering every Playwright criterion in the ticket: marks before a result, popover text on hover and caret, clearing on edit and on selecting another entry, a second Apply showing them again, reload shows none, Add to set append path and non-round-trip and failed-save cases, the one-popover rule, and the marker not covering the started-time text. I wrote no duplicates (Load item 4).

## Run

One `run-command.py` command: link-node-modules, `npm run acceptance:setup`, then `npx playwright test` on four specs:
`aoe4-page-search`, `aoe4-step-annotations`, `aoe4-compact-view`, `aoe4-editor-width`.

Result: 94 passed, 0 failed, 0 skipped (1.9m). This answers the reviewer's open item: the step-annotation, compact-view, editor-width and search specs all still pass with the new mark column. The harness ran on real Chromium.

## Skipped tests

None.

## Mutation checks

None required. I added or changed no test, row, case or assertion, so no unit is checked and no `mutate-<id>` scratch was created. The task checkout was not modified (no tree-record needed).

## Failures

None.

## Criteria not expressible in this harness

None.

## Commit

No commit; branch tip unchanged.

## Verdict
verdict: PASS
tip: 1dd037607bef94e1574309c4873efadbf190d27f
