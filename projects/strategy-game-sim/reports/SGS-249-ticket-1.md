# SGS-249 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-249-build-search-cli.md

## Summary

"Add the `npm run build-search` runner with `--save`". Feature, M16, component aoe4-build-order, risk standard, about 200 lines of business logic. Depends on SGS-246 and SGS-248 (SGS-247 comes in through SGS-248). SGS-246 is a dependency only because it also edits `lib/aoe4-build-order/README.md` (the event loop section; this ticket edits the module map).

Scope:
- `package.json` and `package-lock.json`: script `build-search` and devDependency `tsx`.
- `lib/aoe4-build-order/search/cli-format.ts`: argument parsing, the log line, the summary, the rejection tally, and the save request and call with `fetch` injected.
- A run function with injected read, write and `fetch`, so exit codes and output order are unit-testable. The script itself is `scripts/build-search.ts`, which only wires `process.argv`, `fs`, `fetch`, stdout and exit.
- A new `docs/aoe4-build-order-search.md`.
- `ARCHITECTURE.md`: the `scripts/` row and a `search/` row.
- `lib/aoe4-build-order/README.md`: a module map subsection.
- `README.md`: a commands table row.

Criteria cover:
- argument parsing, including `--save [name]` token handling;
- file and issue exits (2 and 1);
- log lines written while the search runs, and `--quiet`;
- output determinism, and `--seed` and `--budget` overrides;
- the no-best exit 3 with its rejection tally, and no `fetch` call;
- the `--save` request: URL, body, and name precedence (explicit, then template, then file name, cut to 100);
- the `--save` reply table (201 succeeds; 400, 413, 429 with Retry-After, 503, a malformed 201 and a network error exit 4);
- exit 0 only when the search and any requested save both succeeded;
- one real child-process test through `tsx`;
- `tsc` and `lint:dup`;
- docs claims.

Decisions the ticket adds beyond the design, each small:
- `--save` takes the next token as its name unless it starts with `--`.
- `--site` without `--save` is accepted and unused.
- The default save name is the template name, else the template file's last path segment, cut to `SAVED_NAME_MAX_CHARS`.
- A blank or over-100-character explicit `--save` name is exit 2.
- A 201 whose body lacks the `CreateNamedBuildResponse` keys is exit 4.

Diagram: one Mermaid flowchart, because the runner crosses the file, the search core and the live site. No other diagram.

Open questions: none.

Overlap and dependencies:
- SGS-246 edits `lib/aoe4-build-order/README.md` (event loop section); this ticket edits its module map. The overlap is declared through `Depends on`.
- The ticket names no example template: the examples ship in the next ticket (outline E). That ticket adds `data/aoe4-build-order/README.md` and links the search doc.
- Plan questions folded in: Q15 (save body, link and name cap).
- On merge: none. The `tsx` install is a lockfile change only, and the live save is the owner's check (plan Human actions).

Lint (`ticket-lint.py --graph ... --spec`): no errors. Three `code-search` warnings stand (criteria on output, the entry point and `tsc`). They are false positives: the lint matches the word "search" next to a `.ts` file name, and these criteria prove behavior with tests, not by searching code.

Scratch checkouts: none made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-249-build-search-cli.md
risk: standard
questions: 0
