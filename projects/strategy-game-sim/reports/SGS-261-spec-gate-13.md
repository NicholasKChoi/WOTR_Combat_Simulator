# SGS-261 spec gate (round 13, after re-spec 2)

ticket-lint: no errors, no warnings. Code read at origin/main (fetched). SGS-258, SGS-259 and SGS-260 are integrated, so their names are now on the base.

Checked and fine:
- Re-spec 2 direction is coherent: full-size Civ select, wrapping allowed, specs that fail only on bar height re-baselined by a stated rule, split-scroll `hovering the last step annotation shades a chart that is on screen` (exists at `acceptance/aoe4-split-scroll.spec.ts:88`) named first. The superseded Rework 2 item is marked superseded.
- The doc's "run bar never takes more than 40% of the viewport height" stays true: `.runBar` carries `max-height: 40dvh` with `overflow-y: auto`, so a taller bar does not break it.
- No overlap with SGS-263: its spec is `acceptance/aoe4-civ.spec.ts`; the ticket's `aoe4-civ-select.spec.ts` is a different file. SGS-263 states the same select placement and disabled rule as this ticket.
- Items 3 to 5, 7 to 10, 12 and 15 unchanged since round 4 and still hold (Risk standard, On merge `none`, no open questions, size about 145 LOC).
- Docs list is unchanged and still the full set of stale sites (`docs/aoe4-build-order-ui.md` run bar, English catalog, English data's choices, Data patch line, Build sets).

## Notes

- `design/M18.md` still places the select "in the editor toolbar before the paste box". Fix when next touched.

## Spec gaps

- Acceptance criteria 9 (full-size select) - it requires the Civ label to sit "level with the `Build` and duration labels (same top ...)", but Scope accepts that at 1280 px the bar wraps because the Civ field does not fit beside the Build select and the duration field. Whichever control wraps, its label is no longer at the same top as the others, so the criterion cannot hold in the end state Scope requires, and the implementer must guess between shrinking the field and failing it - rewrite the alignment part as a property that holds with wrapping: each label sits directly above its own control, and the Civ select's computed font size and rendered height equal the Build select's; drop "same top" [mechanical]
- Scope, Civ select / Run bar - the criterion is proven "by a case in `acceptance/aoe4-civ-select.spec.ts`", a file that does not exist at the base and that Scope never lists as new, while Out of scope sends the Playwright spec to a later ticket; an implementer cannot tell whether to create it or whether it is another ticket's - add the file to Scope as new in this ticket, limited to the full-size case, and state that the later civ spec (`acceptance/aoe4-civ.spec.ts`) covers the behavior cases [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
