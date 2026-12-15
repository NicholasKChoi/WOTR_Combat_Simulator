# SGS-247 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-247-search-template.md

Summary: "Parse and expand build-search templates". Feature, component aoe4-build-order, Milestone M16, Priority medium, Risk high, depends on none. It adds two new files, `lib/aoe4-build-order/search/template.ts` and `template.test.ts`, and edits no existing file. About 500 lines of logic, kept as one ticket: the one-pass parser shares the block tree and the expression evaluator with the expansion that runs for the `paste` check, so a split would tear one contract. The criteria cover:
- defaults and every `#search` directive;
- each issue code with line numbers and boundaries;
- operator precedence and associativity, integer division, `#if` and `#repeat` semantics;
- `@{expr}` time holes;
- `lineMap`;
- the paste-issue line mapping;
- expansion failures versus throws;
- a work bound;
- purity and `structuredClone`;
- a header-example round trip through `textToBuildOrder`.

Risk is high, not the plan's standard. The plan notes the over-250-line trigger, and PROJECT.md `strongModelTriggers` makes that high.

Diagrams: none (single component, outside the core control loop).

Names fixed for SGS-248 (the design leaves `ScoreSpec` and `SearchConstraints` open):
- `ScoreSpec { category: SpendCategory; times: number[]; floatWeight; floatFrom; floatTo }`, all in seconds.
- `SearchConstraints { ages: {age: 2|3|4; by: number}[] (sorted ascending); stallSeconds: number }`.
- `TemplateIssue { code; message; line }`.
- `SearchTemplate.name` is `''` when there is no `#search name` line. The parser gets no file name, so the runner supplies the file name as the default.
- `SearchTemplate.lines` is opaque plain data, so a template survives `structuredClone` (useful for the M17 worker).
- Holes are in declaration order.
- `expandSearchTemplate` returns `{ok:false, reason}` for runtime failures and throws for an invalid point, as the design says.

Decisions I made where the design is silent. None is an owner question; each is written into the ticket, and SGS-248 and the runner ticket should know them:
- A repeated single-valued directive (`duration`, `score`, `float`, `stall`, `budget`, `seed`, `name`) is a `directive` issue, not last-wins.
- A hole named `and` or `or` is a `directive` issue, since they are expression keywords.
- A duplicate value in an explicit list is a `directive` issue.
- A default score or float window that does not fit a shorter explicit duration is a `directive` issue on the `duration` line.
- `#repeat` takes arithmetic only; a comparison there is an `expr` issue.
- `empty` is reported on line 1. A paste issue with no line, and a start-point expansion failure, are `paste` issues on line 1.
- The `paste` check runs only when parsing found no other issue.
- A paste syntax message must not quote the output line number, which directive lines shift.
- Expansion has a work and text bound (output past `SIM_INPUT_BOUNDS.textChars.max`, or too many template lines visited). Eight nested `#repeat 200` blocks would otherwise hang or exhaust memory, since the design only bounds written steps through `textToBuildOrder` after the string exists. This is an S3 concern.
- Expansion also fails on a negative `@{expr}` time and on a non-safe-integer value.
- A time hole is `@` immediately followed by `{expr}`.

Browser-safety (no `node:*`, `fs`, `process`, React) is a Scope constraint, not an acceptance criterion. A test can prove it only by searching the source, and the ticket rules bar search criteria on code. Review should check the imports.

Independent of the skip-marker ticket: no test here uses `skip after`. The design's header example is exercised without its `skip after 30s` line. The example templates (outline E) are where that dependency appears.

Overlap with open tickets: none. TASK-GRAPH has no open row, and no file is shared with another ticket. The graph-aware lint printed no `sibling-overlap`.

Lint: `ticket-lint.py --graph --spec` printed no errors. One warning stands: `loc` (500 is above 400). The LOC estimate states why it is one unit, as the warning asks.

Not run: no mutation or search criterion exists, so I ran no command criteria. I made no scratch checkout.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-247-search-template.md
risk: high
questions: 0
