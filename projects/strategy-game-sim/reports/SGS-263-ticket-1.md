# SGS-263 ticket report 1

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-263-civ-playwright.md

## Summary

"Cover the civ picker in Playwright, pick the acceptance helper's catalog by the text's civ, and describe two civs in ARCHITECTURE.md". Component aoe4-build-order, Milestone M18, Risk low, about 20 lines of business logic. The new spec is about 120 lines of test code.

Depends on SGS-261 (transitively SGS-258 to SGS-260). It takes `CivSelect`'s test id, label, run-bar place and disabled-in-set rule from that ticket.

- `acceptance/helpers.ts`: `buildOrderFrom` converts against `civCatalog(textCiv(text))`.
- `acceptance/aoe4-civ.spec.ts` (new) has five cases:
  - pick Abbasid and run, then back to English;
  - validation follows the civ;
  - reopen a saved link (`?n=` from Save as copy, and a `?b=` made by the API);
  - a mixed English and Abbasid set shows two runs and the select is disabled;
  - Tab and arrow-key reach.
- `acceptance/aoe4-build-order-from.spec.ts`: one added case for an Abbasid text.
- `ARCHITECTURE.md`: one table row for the per-civ data files and the `civ-catalog` module.

The spec's Abbasid text is inline, so it does not depend on SGS-262's fixture.

## Type

Launch Type was "Feature unless it changes no visible behavior (then Chore)". I wrote Chore. It adds tests, a helper change and a doc row, and changes no behavior the owner sees. Scope states this. The criteria say pre-existing assertions are kept, and the only existing spec edit is one added case.

## Diagrams

None. It is a test and doc change, so the template's "no diagram required" sentence is used.

## Open questions

None.

## Overlap with SGS-262 (needs manager action)

`acceptance/aoe4-build-order-from.spec.ts` and `acceptance/aoe4-build-order-client-check.spec.ts` loop every `listBuilds()` entry through `buildOrderFrom`. When SGS-262 appends the Abbasid Dark Age build to `builds.ts`, both specs throw `unknown civ` unless this ticket's helper change has landed first.

Outline E assumed D's catalogs were enough. They are not, because the helper stays English. I recommend SGS-262 `Depends on` SGS-263. Order would be SGS-261, then SGS-263, then SGS-262. There is no cycle, since SGS-263 uses only inline text. I did not edit SGS-262, which is a parallel sibling. The ticket records this in a "Sibling note for the manager" paragraph.

`ticket-lint --graph` was run for SGS-263 alone. SGS-262's file did not exist yet, so `sibling-overlap` could not be checked against it.

## Lint

Run with `--graph` and `--spec` against `origin/main`. Two errors were fixed:

- the Invariants field now names the AoE4 entry, because the scope's `lib/` paths match it;
- `civ-catalog` is now described as the new module from SGS-259.

One warning stands, `review-only` on the ARCHITECTURE.md criterion. That criterion is on a doc, which is the allowed review-checked form. As a low ticket, the self-check items 1 to 15 and 17 were not itemized.

## Unverified items

- The design's Abbasid paste sample is not confirmed to simulate cleanly. The ticket lists this as an unverified assumption, and the spec must first assert that the text converts under Abbasid and fails under English.
- The `CivSelect` option values and labels come from SGS-261's text, not code. The spec selects by `CIV_NAMES` label.
- No scratch checkout was made.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-263-civ-playwright.md
risk: low
questions: 0
