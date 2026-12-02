# SGS-231 spec gate (report 2)

Read at origin/main. `ticket-lint.py` printed no errors and no warnings. The ticket's facts check out against the base:
- The five `it.runIf` lines exist in `lib/aoe4-build-order/builds.test.ts`.
- The "13 skipped" count is right: `King` matches only the Knight build (3 tests skip on 3 builds each), and `1TC` matches 2 builds (2 tests skip on 2 builds each).
- The per-build facts hold:
  - Only the Knight and Spear builds have `kings-palace`.
  - Only the two 1TC builds lack a `gold#2` reaction.
  - The Spear build has no sheep reaction.
- The seven failing cases it lists are consistent with the build files.
- `runIf` appears only in `builds.test.ts` (plus `simulate-triggers.test.ts`, which the ticket excludes).

Items 3-5, 7-12 and 14-17 pass. Risk `standard` is right for a tests-only change. Unverified assumptions `none` is right because there is no external service.

## Notes
- Scope's sheep exclusion says "backlog item below", but the ticket has no backlog item below. Out of scope says to report the idle villagers, so reword it to "reported as a backlog item".
- Criterion 3's guard is a test over a table or predicate set. Name the check it fails on (a check that matches none of the four builds), not only the palace mutation.

## Spec gaps
- Scope / Acceptance criteria 1 and 4 - Scope keeps the "second deposit stays stocked at 3600 s" assertion "for the 1TC-named builds", and criterion 4 requires it to run for `ENG 1TC` and `ENG 1TC Council Hall`. Criterion 1 forbids selecting a build by name substring, except the one sheep exclusion. An implementer can't tell whether this check may select by `includes('1TC')`, which criterion 1 forbids. They also can't tell what step-derived rule to use, and the other candidate rules differ. A rule keyed on the second deposit not being the source of any reaction selects exactly the two 1TC builds today. Both 1TC builds also differ in how many gold reactions they have, so a rule on reaction count would not pick the same set. Propose fixing the selector as a rule over the build's steps, for example "builds with no reaction that moves gatherers `from` `gold#2`". The alternative is to extend criterion 1's explicit-name exception to this check with a comment. Either way, state that the check must fail loudly if it selects none of the builds, and keep the guard in criterion 3 covering it.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
