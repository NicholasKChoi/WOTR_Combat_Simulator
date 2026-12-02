# SGS-225 ticket report 7 (re-spec 2)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-225-open-build-set.md`

## Summary

SGS-225 "Open a build set by link or from the select, switch members, and draw every member's run" (aoe4-build-order, Feature, M14, risk high). It is ~395 business-logic lines, up from 390. It depends on SGS-221, SGS-224, SGS-222 and SGS-223. This re-spec folds in review 6's single spec gap: how the member picker shows a label too long for the run bar. The designer has since written the rule into `design/M14.md` Behavior rules ("member picker / long label", plus the Decisions line). Scope now states that rule as the design does:
- one line, never wraps;
- each button is at most one third of the picker (flex shrink, `min-width: 0`);
- the swatch and `<position>. ` never shrink;
- only the name text is cut, with a CSS ellipsis, and only when it overflows its button, so there is no fixed `rem` cap;
- the full label is in `title` and `aria-label`.

Two new `(respec 2)` criteria cover it:
1. A static-render test: `title` and `aria-label` hold the full label for a 100-character name.
2. A browser spec in `aoe4-build-sets.spec.ts`. At 1200 px with three 100-character names it checks the 40% run-bar share, a cut name span with an ellipsis on one line, `title` equal to the full label, buttons no wider than a third of the picker, and an uncut prefix and swatch. It also checks that a 2-character name is not cut. At 1800 px it checks that a name which fits its one-third share but is wider than a fixed `rem` clip shows in full, a case the design's test list leaves out. Without it, the branch's fixed `8rem` clip, the alternative the design gave up, would pass.

The docs Scope and docs criterion now require the doc to state the long-label rule. They also name the load paragraph's "For either key, an unknown or malformed id shows ..." sentence, which reading three keys makes untrue. This was review 6's non-blocking note, confirmed at `origin/main` in `docs/aoe4-build-order-ui.md`.

Spec-gate 4 was READY with no `## Spec gaps`; its notes were all already folded in, so it needed nothing.

Branch work at `ada0ea8` mostly stands. The fixed `max-width: 8rem` in `.memberName` (`workbench.module.css`) and the missing `aria-label` on `set-member` buttons must change. Review 6's blocking findings 1-3 are code and test fixes, not spec, and are still owed on the branch:
1. The unavailable member's `m2` count-0 assertion is missing.
2. The "one run with bare keys" assertion after choosing a template is missing.
3. `postSet`/`createNamed` duplicate the `createSetFixture` writes.

## Diagrams

The existing state diagram is unchanged; the label rule changes no state transition.

## Open questions

none

## Overlap

None new. No open ticket touches `set-member-picker.tsx` or the picker styles.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main`: no errors. An error for a path to the design doc, which does not exist at the code repo base, was fixed by naming the design in prose. One warning stands: `review-only` on the docs criterion. That criterion covers doc text no test can run, so a reviewer-read check is allowed; spec-gate 4 accepted the same warning.

The self-check of spec-gate items was skipped because the ticket is `high`; spec-gate runs it.

Searches:
- No test at base pins the picker; it is new in this ticket.
- The docs search over `docs/aoe4-build-order-ui.md` found the "either key" sentence, now in Scope.
- The other doc sites are unchanged from spec-gate 4's check.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-225-open-build-set.md
risk: high
questions: 0
