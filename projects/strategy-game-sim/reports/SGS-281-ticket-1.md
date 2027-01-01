# SGS-281 ticket report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-281-english-2tc-and-council-hall-guides.md`

**Summary.** "Add the English 2 TC and ENG 1TC Council Hall guides", component aoe4-build-order, milestone M21, Feature, risk standard, about 4 lines of code (two imports and two list entries) plus two JSON files and tests. Depends on SGS-280. Covers M21.1 and M21.2. Launch type and written type are both Feature. No diagram required. No open questions. Written against `origin/main` 2c28757, with SGS-280's end state taken from its ticket.

**What was checked.**
- Both live guide pages answered on 2027-01-01, and the times and villager counts I compared match the design's "Layouts" rows.
- `english-2tc` population: the guide dates only two houses and then says to keep a house ahead. Town Centers and houses give 10 supply each (`rules/english.json`), and the guide passes 40 villagers. The design's example sets `autoHouses: false`, so the ticket also has the standing instruction written as house steps, recorded in `choices`.
- The ticket adds one case the design does not state: the simulated villager count at 11:00 in `english-2tc` is at least the guide's 50, so missing houses fail a test. The design's trial run gave 54, with draft transcriptions.
- The Council Hall guide keeps auto-houses, because it does not schedule its houses.
- Searches over tests and docs at the base found nothing that these two files make untrue. The base has no `guides/` directory or guide docs.
- `ticket-lint.py --spec` runs clean.

**Overlap.**
- SGS-282 (Abbasid guides) also adds lines to `guides/guides.ts`, and both depend only on SGS-280. The plan runs them in parallel: the conflict is a few adjacent import and list lines.
- SGS-283 (`guide-check`) edits the two READMEs that SGS-280 writes. SGS-281 touches them only if SGS-280's text says which guides are stored. Lint warned while the ticket named the README paths; the Docs line no longer names them. No dependency is set.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-281-english-2tc-and-council-hall-guides.md
risk: standard
questions: 0
