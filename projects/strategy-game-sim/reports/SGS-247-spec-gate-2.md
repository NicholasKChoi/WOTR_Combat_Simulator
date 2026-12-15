# SGS-247 spec gate (round 2)

Ticket: tickets/SGS-247-search-template.md. Read at origin/main (Depends on: none).

## Lint

- `sibling-overlap` with SGS-246 on `model.ts` and `schema.ts`: judged not a gap. SGS-247 only imports from both (Scope: "New files only"), and SGS-246 only edits them, so the two can run in parallel.
- `loc` 500: the LOC estimate says why it is one unit (shared block tree and evaluator). Accepted.

## Checks

Items 1, 3 to 12 and 14 to 17 pass.

- Every imported symbol exists at origin/main: `textToBuildOrder`, `buildOrderCatalog`, `SIM_INPUT_BOUNDS.textChars` and `.durationSeconds`, `SpendCategory`, `formatMinSec`, `ENGLISH`.
- `ScoreSpec` and `SearchConstraints` match the field names SGS-248 reads.
- No existing test pins the files of `lib/aoe4-build-order/`. The jscpd test config covers the new test file, as the ticket says.
- The high-risk hotspots each have a failing-capable test:
  - operator precedence;
  - the work bound;
  - the `lineMap` mapping;
  - collecting every issue, with no `paste` check when another issue exists.
- No stale docs.

## Notes

- The LOC estimate says "thirteen `#search` directives". The design table has ten forms, counting hole range and hole list separately. It is only in the estimate, not a criterion, but correct or drop the count.
- Hole-name syntax: the design fixes `[A-Za-z][A-Za-z0-9]*`. The ticket does not say whether names are case-sensitive. State it, since `F` and `f` would otherwise be a guess.
- `#end` with trailing tokens is not stated. It can stay unspecified.

## Spec gaps

- Grammar, `paste` check - "whose message no longer quotes the output line number" covers only the leading `line N:` prefix. At origin/main, `schema.ts` line 639 appends a second output line label to cross-step messages (`<tech> is already researched by line M`, from `stepLabel(earlier)`). That second number is an output line, not a template line, so an implementer could leave it or drop it. Proposed fix: say that every `line N` an issue message quotes is rewritten to the template line through `lineMap`. Add a criterion with a template where a directive line shifts the numbering and the same tech is researched twice, so both numbers differ from the template lines.
- Acceptance criterion 3 (`directive` issues) - the design table rules that Scope adopts ("Defaults and bounds are those of the design table") have no test row. Add rows for these cases, each with the expected template line. A `#search float` window with `from >= to`. A float window with `to` past the duration. A negative float weight rejected, and weight 0 and a decimal weight such as 2.5 accepted (the design says "w is a number >= 0", and SGS-248 relies on weight 0). An `#search age` value other than 2, 3 or 4. A hole name that does not match `[A-Za-z][A-Za-z0-9]*`, as a `directive` issue. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
