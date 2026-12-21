# SGS-257 review 6

- Ticket: SGS-257 (Bug, standard), after Rework 1. Branch `sgs-257-search-hole-labels`, tip c4749c3562a1312005341257b5527aef89ba49c3, base `origin/main`. This is a full review of the whole branch, plus a check of both Required fixes from review 4.
- Scratch: `worktrees/review-sgs-257-search-hole-labels`. The diff touches 5 files: `search-panel.tsx`, `search-panel.module.css`, `search-panel.test.ts`, `acceptance/aoe4-page-search.spec.ts` and `docs/aoe4-build-order-ui.md`. Since f32dc47 (the tip review 4 bounced), only the spec (+1 line) and the doc (one word) changed. No production code changed.

## Blocking findings

None.

## Review 4 Required fixes

1. `docs/aoe4-build-order-ui.md:275`: landed verbatim. The text now reads "a visible `Holes` heading and a short hint show at all times:", and the rest of the paragraph is byte-identical to f32dc47 (`git diff f32dc47 HEAD`). Every fact review 4 listed is still there: under the form, a visible heading reading `Holes`, shown at all times, and the clause after the colon unchanged.
2. `acceptance/aoe4-page-search.spec.ts:343`: landed verbatim. `await expect(byId(page, 'search-holes-hint')).toBeVisible()` now sits right before the `toContainText('{NAME}')` line. Implementer report 5 records the break: adding `d-none` to the hint `<p>` at `search-panel.tsx:214` fails at spec:343 with "Expected: visible, Received: hidden". Without the break the spec passed. Neither commit changes anything else.

## Acceptance criteria

1. Zero rows show the visible heading, the `{NAME}` hint and the empty-state line, `search-holes` is taller than 0 px, and a Playwright test asserts this (fails at the base). **pass**.
   - The spec asserts each part: heading at :342, hint visible at :343, hint text at :344, empty-state line at :345, height above 0 at :347.
   - The record shows the test failing at base 11e8a80 at :342, the missing-heading assertion, which names the bug.
   - The inspection measured `search-holes` at 32.4 px with zero rows at every width.
2. After Add hole, the Name, Values and Start labels and the example are visible, and the empty-state line is gone. **pass**.
   - Spec:350-354 checks this with exact-text locators scoped to `search-holes`.
   - The inspection found each label's left edge and width equal to its input column's at all four widths.
3. The hint names `{NAME}`; unit tests cover the heading, hint and empty-state line at zero rows and the labels at 1 and 3 rows (fails at the base). **pass**.
   - The tests are at `search-panel.test.ts:124-139`. All 21 tests in the file pass.
   - The base has no such markup.
4. Accessible names, `aria-invalid` marking and Tab order are unchanged, and the existing tests are unedited. **pass**.
   - The diff only adds tests, and no existing assertion changed. Both implementer reports list no pre-existing test edited.
   - The inputs keep their `aria-label`s (`search-panel.tsx:239`). The label row is `aria-hidden` spans.
   - The inspection's Tab walk read name, values, start, remove, next name at every width.
5. `docs/aoe4-build-order-ui.md` "Searching from the page" states the heading, hint, empty-state line and labels. **pass**. I checked each sentence against the code at the tip:
   - "Under the form": `HoleRows` renders after the fields grid (`search-panel.tsx:184`).
   - "short hint", shown "at all times": rendered unconditionally (`:214`).
   - `{NAME}` and the Copy-build clause: hint text at `:215`.
   - Empty-state text: `:219-221`.
   - Labels and the `(e.g. 6..25)` example: `:224-228`.
   - "not focusable": plain spans.
   - "each input keeps its own accessible name": `:239`.
6. No INVARIANTS.md regressions. **pass**. See below.

## Invariants touched

- A1, A2, A3 (paths match `components/apps/aoe4-build-order/**`): **hold**. The diff is markup, CSS, tests and docs. It adds no cost, time or rate literal and touches no simulation, spend or randomness code.
- S1-S3: the diff touches none of their paths and adds no cross-app import.

## Contract checks

- spec-checklist:
  - Contracts: the new test ids (`search-holes-hint`, `search-holes-empty`, `search-holes-labels`) do not collide with any Key surface. The diff adds no API, field or metric.
  - Scope: nothing out of scope in CONTEXT.md, PROJECT.md or the ticket is implemented. Copy build, the grammar, validation, the 16-hole cap, the Tab order, `design/M17.md` and `golang/` are all untouched.
  - No open question is answered with an invented constant. The names are fine.
- Bug record: present, and it fails on the assertion that names the bug (above). The fix is in `HoleRows`, the cause the ticket's Context names.
- Mutation record: I ran `mutation-items.sh check` on the task checkout with `origin/main`, `SGS-257-implementer-3.md` and `SGS-257-implementer-5.md` (no acceptance-test report exists, so no `--skip-hash` or `--skip-item`). It printed nothing and exited 0, so every item has a row and the hash in report 5 is current.
- Reading the rows:
  - Each failing `file:line` is the assertion for its own row.
  - The claim rows cover what the test names claim: heading, hint, empty-state line, no labels at zero rows, labels and example at 1 and 3 rows, hint kept, and the swap on Add hole.
  - Report 5 carried the old spec rows over with new line numbers and did not rerun them. The inserted line (hint visible) runs before every assertion those breaks fail on. None of those breaks hides the hint, so each still fails at the same assertion and the carried rows stay valid.

## Linter

- `npx tsc --noEmit && npm run lint:dup`: no type errors, 0 clones in both jscpd configs.
- `npx next build`: passed.
- `vitest run components/apps/aoe4-build-order/search-panel.test.ts`: 21 passed.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran.

## UI inspection

I served the task checkout with `npx next dev` on port 3463 and ran `inspect.cjs` (in `/tmp/claude-1000/review-SGS-257-6/`) in the same command. The server was then stopped, and the port was free afterwards.

I loaded `/apps/aoe4-build-order` and opened the Search view at 375, 1200, 1280 and 1800 px, in three states each: zero rows, one row and three rows.

- Overflow (clipped content, or button, span or input content wider than its box): none. Remove measures 88/88 px.
- Overlap between siblings in the label row and the hole rows: none.
- Words broken mid-word: none.
- Label and input columns: equal left edges and widths in every state at every width.
- `search-holes` height: 32.4 px at zero rows, 72.0 at one row, 159.2 at three rows.
- The hint takes 3 lines everywhere, which agrees with the doc's "short hint".
- Tab order: name, values, start, remove, next name.
- Horizontal page overflow at 375 px only. This comes from the page's existing minimum layout (the panel is 534 px wide at 375 and at 1200), not from this diff, and 375 px is below the supported minimum.
- Screenshots I read: `section-1280-zero.png` and `section-1280-three.png`. The heading, hint and empty-state line show at zero rows. With rows, the labels line up over the inputs and the example `(e.g. 6..25)` is visible.

## Conventions

- The heading uses `form-label d-block mb-1`, the same classes as the Template label in the same file. The hint uses `form-text`, as the page's other helper lines do.
- The label row uses `cn(styles.holeRow, 'form-text')`. `form-text` is a component class, not a `d-*`, `flex-*` or spacing utility, so the rule against mixing them with module CSS is kept.
- The unit tests reuse the file's `view`, `withHoles` and `textOf` helpers. The 1 and 3 row cases share one `it.each` table, like the one at `search-panel.test.ts:117`.
- The acceptance test uses the spec's `openPage`, `openSearch` and `byId` helpers, as its siblings at spec:300-335 do.
- The diff copies no helper or constant.

## Non-blocking notes

- `acceptance/aoe4-page-search.spec.ts:347` reads `boundingBox()` once and compares it to 0 with no retry. The LESSONS.md rule is about comparing layout values from separate reads, which this is not. Still, `await expect.poll(async () => (await holes.boundingBox())?.height ?? 0).toBeGreaterThan(0)` would be safer the next time the test is edited. Review 4 made the same note.
- Doc line 275 says the labels sit "above the row's three inputs". The page shows one label row above all rows, with columns aligned, not a label row per row. A reader is unlikely to be misled.
- Implementer report 5 says the hint is "two sentences", but it has three (`search-panel.tsx:215`). That is a report-only slip; nothing shipped says it.

## Coverage

- Reviewed:
  - every file in the diff;
  - `HoleRows` and its neighbours in `search-panel.tsx`;
  - the unit test helpers;
  - the spec's Search-view siblings;
  - the doc paragraph against the code;
  - both implementer reports and review 4.
- REPO.md checklist: "Every diff" (build, and the page loaded through its flow in the inspection) and the AoE4 section (screenshots at 1200, 1280 and 1800 px, no overflow or overlap, messages read as plain sentences). No other section applies.
- Not run, per the role: the acceptance spec and suite, and the full `npm test`.
- No LSP tool was available. `HoleRows` is file-local with one caller (`search-panel.tsx:184`).

## Verdict
verdict: APPROVE
tip: c4749c3562a1312005341257b5527aef89ba49c3
