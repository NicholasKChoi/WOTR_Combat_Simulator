# SGS-258 ticket report 6 (re-spec fold-in of Q186 option B)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-258-abbasid-data.md

Changes (no notes section, no open question added, no new Re-spec section):
- Rework 1, first Required fix, rewritten: re-read each page through the Fandom MediaWiki API URL (host `ageofempires.fandom.com` must be allowed; if refused, report `blocked` naming the host); cite page, section and read date as `rules/english.json` does. It lists the owner's findings per value: starting resources verified except stone (0, stays `unverified: true`, source says no page lists it); Scout, Capital Town Center, TC and House pop 10, House of Wisdom age 1 verified (`unverified: false`); 6 villagers on sheep and start age 1 stay `unverified: true` with sources saying plainly no page lists them. A contradicting page read means stop and report.
- Removed the old "gh api / web tool" and "if no page is reachable" wording.
- Scope Data files line for `rules/abbasid.json`: added that pages are read via the API and which values stay unverified.
- Unchanged: the drop-factory-wording fix and the two mutation-record rows. Acceptance criteria needed no change (they test only non-empty `source` and boolean `unverified`).

Lint: `ticket-lint.py --graph --spec` exit 0, no output.
Diagrams: none. Overlaps: none. Open questions: 0.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-258-abbasid-data.md
risk: standard
questions: 0
