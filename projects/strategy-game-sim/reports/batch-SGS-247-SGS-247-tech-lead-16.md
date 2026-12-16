# Tech-lead gate: batch SGS-247-SGS-247

## Decision

No blockers and no untested hotspots. I opened a draft PR.

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/254 (base `main`, **new**, head 33fc13038ba49c4e6362fff68423f6067c848734)

  ## Merge risk
  **low** - a new module with no production caller plus two `export` keywords; a revert undoes it, it touches no public surface or `criticalPaths` symbol, and unit tests pin the parse and expansion rules.

  ## Review focus
  No hotspots: the module has no production caller yet, and its subtle rules (operator precedence, paste-message line rewriting, the work bound) each have a pinning unit test.

## Reviewed

- Range: `a218725..33fc130` (merge-base with `origin/main`, which is also the `origin/main` tip), 9 commits.
- Files: `lib/aoe4-build-order/search/template.ts` (+561, new), `lib/aoe4-build-order/parse-text.ts` (+2/-2, export only), `lib/aoe4-build-order/search/template.test.ts` (+462, tests).
- Reviewable LoC: +563/-2 (tests excluded).
- Stack check: one standalone member on `main`. Its dependency SGS-246 is already integrated, and the diff holds only this task's files.

## Checks

- Invariants: no violation found.
  - A1: no game numbers in the template; defaults are search settings, not costs, times or rates.
  - A3: parse and expand are pure. There is no module-level mutable state, and the template is plain data, as the `structuredClone` and frozen-template tests show.
  - S3: expansion is bounded by output characters (`SIM_INPUT_BOUNDS.textChars.max`), a work count that charges node visits, repeat copies and expression items (`MAX_EXPANSION_WORK`), a repeat count of at most 200, and a block depth of at most 8.
  - A2: not touched.
- Irreversibility: none. No schema, data or migration change.
- Concurrency: none.
- Security: none. No secrets, no I/O, no route.
- Contract and API: `parse-text.ts` only gains two exports. `quote` and `SECONDS` keep their bodies unchanged, so no existing consumer changes.
- Milestone Safety and contracts: the module reuses `textToBuildOrder` unchanged and is browser-safe (no node, fs, process or React import).
- Open questions: PROJECT.md has none, and the ticket has none.
- `criticalPaths`: not touched.

## Non-blocking notes

- `template.ts:447` `pasteIssues`: `expanded.lineMap[line - 1] ?? line` falls back to the output line number if `textToBuildOrder` ever cites a line past the expanded text. That cannot happen today, so it is not a defect.
- `template.ts:451`: the `\bline (\d+)\b` rewrite applies to the whole paste message. The rewrite cannot misfire on user text, because a quoted token is whitespace-free and cannot contain `line N`. A future paste message with a different `line` phrasing would be rewritten the same way.
- The ticket's risk tier is high. I rated the PR's merge risk `low` from the diff factors: it has no consumers, it is additive, and a revert undoes it.

## Verdict
verdict: OPENED
pr: SGS-247 254 33fc13038ba49c4e6362fff68423f6067c848734 new
