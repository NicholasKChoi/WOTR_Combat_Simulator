# SGS-261 spec gate (round 15, after re-spec 3)

ticket-lint: no errors, no warnings. Code read at origin/main (fetched).

Checked and fine:
- Both gaps from round 13 are closed. Criterion 9 now asserts equal computed font size and rendered height plus each label directly above its own control, which holds whether or not the bar wraps. Scope lists `acceptance/aoe4-civ-select.spec.ts` as a NEW file limited to the full-size case (confirmed absent at origin/main), and Out of scope sends the behavior cases to `acceptance/aoe4-civ.spec.ts` (SGS-263).
- Named sites exist: `acceptance/aoe4-split-scroll.spec.ts:88` `hovering the last step annotation shades a chart that is on screen`, the other run-bar specs listed, `auto-run.ts`, `use-set-runs.ts`, `search-add-to-set.ts`. `civ-select.tsx` is new, as the ticket says.
- Docs list still covers the stale sites (`docs/aoe4-build-order-ui.md` lines 43 "English catalog" and 96 "English data's choices", plus the run bar, Data patch and Build sets paragraphs).
- Items 3 to 5, 7 to 10, 12 and 15 unchanged: Risk standard, On merge `none`, no open questions, about 145 LOC, Unverified assumptions listed.

## Notes

- `design/M18.md` still places the select "in the editor toolbar before the paste box". Fix when next touched.

## Verdict
verdict: READY
