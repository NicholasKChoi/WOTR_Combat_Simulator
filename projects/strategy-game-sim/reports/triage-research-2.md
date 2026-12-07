# Triage research 2 (frame depth)

Source: last two bullets of BACKLOG.md. Nothing gathered beyond them. Nothing filed. `decided.sh` skipped on both items because `blocks` is `backlog`, which names no ticket or milestone id.

## Item 1: AoE4 data snapshot staleness

board.py add fields:

- question: AoE4 data is out of date with the game's source: how should we track the refresh?
- kind: decision
- blocks: backlog
- options: A) Standalone bug: treat the stale data as a defect, fix as a ticket | B) Standalone chore: one small refresh ticket, medium priority | C) Debug, cause unknown: investigate first | D) Milestone: plan it as larger work | E) Docs: record it only | F) Drop: ignore it, the weekly check keeps failing
- recommendation: B: the cause is known (14 entries differ from upstream), so a refresh chore is enough
- research: reports/triage-research-2.md
- priority: standard

Body:

```
You decide how much review time a data refresh gets; the failing weekly data check stays red until it is done.
Refreshing may change the numbers users see in simulated builds.
- 14 entries changed upstream, none added or removed: units crossbowman-3/-4, demolition-ship-2, handcannoneer-4, longbowman-2 to -4, monk-3; buildings archery-range-2, council-hall-1, stable-2; technologies armored-hull-3, arrowslits-2, shipwrights-4.
- The scheduled "AoE4 data freshness" check fails on main (CI run 47934052067).
- Recommended: B, priority medium. A bug is wrong because nothing in our code is broken, only the snapshot has aged. F leaves the check failing.
```

## Item 2: SGS-226 follow-ups

board.py add fields:

- question: SGS-226 follow-ups: 1 item
- kind: decision
- blocks: backlog
- options: A) Keep defects only: this entry is not a defect, so it is dropped | B) Triage each: look at the entry on its own | C) Drop all: remove the entry from the backlog
- recommendation: C: it is a nit, an unused import in a test file with no effect on users
- research: reports/triage-research-2.md
- priority: low

Body:

```
You decide whether a cosmetic leftover is worth any ticket; nothing else waits on this.
- An unused import in the build-order set-open test file (already on main, found while reviewing the set-open work). Cosmetic only. Recommended: drop.
```

## Unknowns

- Whether the lint config would flag the unused import (unverified; frame depth).
- Whether a refresh changes simulated numbers (unverified); the ticket should show before/after for the 14 entries.

## Sources

BACKLOG.md last two bullets; /home/choin/git/code-factory/templates/QUESTIONS.md.
