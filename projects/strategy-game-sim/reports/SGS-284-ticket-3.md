# SGS-284: ticket report (re-spec 1)

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-284-fit-gather-and-walk-numbers.md`

**Summary.** "Correct the gather and walk numbers from the calibration guides and hold every guide to its tolerance". Feature, M21, aoe4-build-order, `high` risk, about 30 lines of non-test edits. Depends on SGS-281, SGS-282 and SGS-283. Covers M21.1 (set-level rules), M21.4, M21.5 and M21.6 (`summary.json`, calibration docs). All nine gaps in `SGS-284-spec-gate-2.md` are folded in.

**Why it bounced.** Scope step 2 repeated the design's `correct a number` rows without the definitions needed to run them, and the criteria checked the format of the fit's records but not their truth.

## How each gap was closed

| gap | change |
|---|---|
| "qualifies" undefined | Scope defines a moved checkpoint, a miss (any nonzero difference), slow and fast across kinds, and one direction per guide by its summed misses. |
| tie-break | Equal sums go by candidate order (`walkSeconds`, node walks, then drop-offs, nodes in file order), then the smallest change, then the lower value. |
| exceptions and `problems` lines | The fit compares guide copies with every `tolerance` removed, so that line never appears in a trial or a holdout run. |
| holdout undo | Undo rounds newest first, rerunning the holdouts after each. With no round left, no number is fitted. |
| fit evidence untested | New criterion on the guides each source names. |
| exception values untested | New criterion: each `value` must equal the rounded-up miss. |
| guide builds frozen | New criterion, and a pin per guide set before any number changes. |
| floors | New criterion on the floors and the floating cap. |
| stale drop-off `source` text | In Scope for every unfitted trip value of a node whose rate changes, including after a raw rate change, and in criterion 1. |

## Choices for the designer to know

These make design/M21.md more exact. They do not contradict it, and the design file was not edited.

- Evidence is always judged from the numbers before the fit, not from the state each round starts in. This lets a committed test check it exactly, whatever order the changes came in. The cost is that a number cannot be moved to compensate for an earlier change unless the original misses support it.
- A miss within the default tolerance counts as evidence. The design's own trial table reads Feudal misses of 3 s and 5 s that way.
- A number is lowered only on slow evidence and raised only on fast evidence.
- Exception values are held exactly to the rounded-up miss. The design only says how they are set. A later data change that moves a miss to another 5 s step therefore means resetting the value, and the data README will say so.

## Checks

- Read at `origin/main` 2c28757. SGS-280 to SGS-283 have no branch, so their end state comes from their ticket files. No test or trial fit was run, so which numbers will qualify is unknown.
- Searches for the changed values, the calculator claim, floors, trips and walks across tests, docs, READMEs, page help and source comments found no site that Scope's rules or lists miss.
- `ticket-lint.py --graph --spec` exits 0 with no output.

**Diagrams.** None: no trigger applies.

**Open questions.** None.

**Overlap.** No new overlap. SGS-285 reads the `summary.json` this ticket commits and already depends on it.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-284-fit-gather-and-walk-numbers.md
risk: high
questions: 0
