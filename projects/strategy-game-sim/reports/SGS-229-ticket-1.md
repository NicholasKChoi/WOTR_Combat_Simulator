# SGS-229 ticket report 1

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-229-set-marker-zoom-specs.md`

## Summary

"Age-up markers, zoom and population-cap marks for set members on the set fixture". Type Feature (test-only), Milestone M14, component aoe4-build-order, risk low, 0 business-logic lines (about 250 test lines, 8-10 cases across three specs). Depends on SGS-225 (reaches SGS-223 through it). Criteria covered: M14.2, M14.4.

- `aoe4-chart-zoom.spec.ts`: non-active member age-ups follow the window (unlabelled, `data-run`, age-up kind only), the run legend with all lines hidden (shown only while 2+ members have an age-up in the window), and the window surviving a member switch in place of pin/unpin.
- `aoe4-marker-labels.spec.ts`: non-active age-ups follow the Age-up toggle on every chart with that member's dash and no text, the exception when the active member has no age-up, and hidden kinds surviving a member switch.
- `aoe4-population-cap-mark.spec.ts`: one mark per run that reached 200 with `data-run`, own time and dash, only the active run labelled (others have a hover title naming `<position>. <name>`), the label moving on a switch, marks stable under hide/hover/switch, per-mark zoom window rule, and an active member that never reached the cap while others did.

Owner answers are applied as given (active member gets labelled markers; non-active age-ups unlabelled with the position's dash; every run that reached 200 gets a `data-run` mark, only the active one labelled).

Cases take their data from each member's own simulate reply and assert the data condition first. Specs share one `createSetFixture` per describe so the 30/h save budget is not spent. No diagram (single-component, test-only).

## Open questions

none

## Overlap and notes

- Lint (`--graph --spec`) is clean. An initial `sibling-overlap` warning with SGS-228 on `acceptance/helpers.ts` is gone: the ticket only calls `createSetFixture`, and Scope no longer names that file.
- SGS-223 edits the same three spec files (deletes cases). That ordering is covered by Depends on SGS-225, which depends on SGS-223; the ticket says to read the specs at SGS-223's end state, not `origin/main`.
- Which parts of the base tests SGS-223 keeps vs deletes is that ticket's call. Scope states a rule for the remainder, not line numbers.
- Self-check items 1-15 and 17 do not apply (risk low runs them in this agent: the searches for tests and docs the change alters found none: test-only, no docs name these specs).
- Scratch checkout: none made. Fetch of origin succeeded; base read at `origin/main` 648951e.
- Type: launch Type Feature (test-only) kept; no Chore/Bug conversion needed.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-229-set-marker-zoom-specs.md
risk: low
questions: 0
