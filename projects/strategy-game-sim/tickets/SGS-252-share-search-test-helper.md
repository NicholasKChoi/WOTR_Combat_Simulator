# SGS-252: Share the search-template parse helper across the search tests

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: A1-A3 (AoE4 Build Order Simulator, `lib/aoe4-build-order/**` paths); test-only change, none can regress
- **Unverified assumptions**: none
- **LOC estimate**: 25 (one new test-helper module of about 8 lines plus a small test; each copy in five or six test files is removed; no business logic)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md line 32, follow-up to SGS-248 (owner: "just fix these real quick")

## Context

Six test files under `lib/aoe4-build-order/search/` each hand-write the same "parse a template or throw with its issues" helper around `parseSearchTemplate(text, ENGLISH)`. `optimize.test.ts` `parsed()` is a verbatim copy of `template.test.ts` `template()`, and the others differ only in how they build the text or word the error. One shared helper removes the copies and keeps the `lint:dup` (jscpd) check clean as more search tests arrive.

## Scope

This is a test-only Chore: no production code changes, no behavior change, and no pre-existing test assertion changes.

- Add `lib/aoe4-build-order/search/test-helpers.ts` exporting one helper that takes template text, parses it with `parseSearchTemplate` and `ENGLISH` (from `lib/aoe4-build-order/test-helpers.ts`), and returns the `SearchTemplate`, or throws an error naming the parse issues (as JSON) when the parse fails. The name `test-helpers.ts` matches the `**/*test-helpers.ts` pattern in `.jscpd.tests.json`, and Vitest's `include` (`*.test.ts`) does not run it as a suite.
- Replace each local copy with the shared helper, deleting the local function and any import (`parseSearchTemplate`, `SearchTemplate`) that becomes unused:
  - `template.test.ts`: `template()` (and its callers, `probe()` among them).
  - `optimize.test.ts`: `parsed()`.
  - `score.test.ts`: `template(directives)` keeps building its text from directives, then calls the shared helper.
  - `cli-format.test.ts`: `template(lines)` keeps joining the lines, then calls the shared helper.
  - `cli-run.test.ts`: `templateOf()`.
  - `examples.test.ts`: `load()` keeps reading the file, then calls the shared helper.
- Keep the thin wrappers that build the text (score, cli-format, examples) only where they still do something beyond parse-and-throw. Local names that tests use stay unless a copy is a pure alias for the shared helper, which is then replaced by it.
- Add a small test file for the helper (as `cap-test-helpers.test.ts` does for its helper): a valid template returns the parsed template, and an invalid one throws with the issues in the message.
- Searched and found nothing else to change: no doc, README, or comment names these helpers (the `lib/aoe4-build-order/README.md` search section lists only the template module), and no test asserts the old error wording `expected a template, got ...`, so the message may be reworded freely.

**Out of scope:** `issues()` and `expanded()` in `template.test.ts` (they use the parse result without throwing); any production code in `search/`; BACKLOG.md.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Pre-existing tests in the six search test files keep their assertions and expected values; only the local parse helpers are removed or reduced to the shared call
- [ ] A test of the shared helper fails if a valid template is not returned as the parsed `SearchTemplate`, and fails if an invalid template does not throw with its issues named in the message
- [ ] `npm test` passes and `npx tsc --noEmit` reports no unused-import or type errors in the touched files
- [ ] `npm run lint:dup` passes, and no jscpd clone is reported between the search test files for the parse-and-throw helper
- [ ] No INVARIANTS.md regressions

## Open questions

none
