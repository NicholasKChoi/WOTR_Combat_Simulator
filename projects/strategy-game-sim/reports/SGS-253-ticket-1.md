# SGS-253 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-253-search-form-model.md`

Summary: "Search form model", Feature, M17 (criterion M17.1 form and template), component aoe4-build-order, Risk standard, about 240 business-logic lines, Depends on none, On merge none. It adds `readSearchDirectives` to `search/template.ts` (with `parseSearchTemplate` refactored onto it and `SPEND_CATEGORIES` exported) and a new `search/template-form.ts` with `SearchForm`, `SearchFormHole`, `DEFAULT_SEARCH_FORM`, `searchFormLines`, `composeSearchTemplate`, `importSearchDirectives`, `locateTemplateIssue` and `TemplateIssueLocation`. Criteria cover: the directive reader, `parseSearchTemplate` unchanged, a round trip over every shipped `.search.txt` example, form defaults agreeing with parser defaults, `searchFormLines` skip rules and one line per field, import readable and unreadable shapes with later-wins, and `locateTemplateIssue` per issue code, with the body message line rewrite and a tsc and unit gate.

Plan questions folded in: Q2 (`empty` and fallback line-1 issues map to `holes`), Q3 (an exported display-text helper rewrites embedded `line <k>` to body lines; `parseSearchTemplate` untouched), Q4 (readable shapes, no value validation, later wins, hole replaced in place). Q1 is the controller's job and is listed out of scope.

Diagrams: none (single component, no core loop).

Open questions: none.

Notes for the manager:
- Two names are not in the design and are left to the implementer, who must report them so the panel and controller tickets read them from this branch: the body-message display-text helper (Q3) and nothing else. `locateTemplateIssue` locates a float-line issue at one of `floatWeight`, `floatFrom`, `floatTo` and an age-line issue at `ageBy` (the design's location type has no sub-index).
- Known wart, kept out of scope: a form-located issue whose parser message embeds a template line (duplicate hole name) shows the template line number.
- No overlap with open tickets (no open M17 or M16 rows). Lint run with `--graph` and `--spec`: no errors; two `code-search` warnings (lines 54 and 55) are false positives, since those criteria say "search" as a path or test-name word and name no code search.
- No scratch checkout made; code read at `origin/main` after `git fetch`.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-253-search-form-model.md
risk: standard
questions: 0
