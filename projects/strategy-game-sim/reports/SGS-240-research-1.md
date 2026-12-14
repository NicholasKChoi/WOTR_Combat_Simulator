# SGS-240 follow-ups: research (frame)

Source: BACKLOG.md line 29, `[follow-up SGS-240]`. Not verified beyond the source text (frame depth). decided.sh exited 0; nothing bore on this question, so no `Decided so far:` lines.

Classification: DEFECT. The ENG 1TC Council Hall prebuilt build shows wrong timings now: the 17.1 patch made Council Hall "-10% cheaper" for all units and lowered longbow costs, and nothing in the rules files or engine models the discount. Per the rule (A if defect, C if nit), recommend A.

## Draft board item (not filed)

## Q?: SGS-240 follow-ups: 1 item. Keep the defect, triage each, or drop all?
kind: decision
blocks: SGS-240
options: A) Keep defects only: the Council Hall timing gap stays as a backlog fix | B) Triage each: you rule on the item one by one | C) Drop all: the gap is never fixed
recommendation: A: the ENG 1TC Council Hall build shows wrong timings today, so it is a defect, not a nit
research: reports/SGS-240-research-1.md

You decide whether a known wrong result is worth fixing; nothing else waits on this.
- The ENG 1TC Council Hall prebuilt build ignores the patch 17.1 Council Hall discount (units "-10% cheaper", longbow cost cut), so its unit timings come out wrong. Defect. Recommend keep.

### Answer

## Sources
- /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/BACKLOG.md:29 (files named there: data/aoe4-build-order/aoe4world/english.json, lib/aoe4-build-order/builds.ts)
