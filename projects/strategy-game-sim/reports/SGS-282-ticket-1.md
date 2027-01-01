# SGS-282 ticket report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-282-abbasid-guides.md`

## Summary

"Add the Abbasid Eco Wing 2TC and 3-4 TC guides" (Feature, M21, aoe4-build-order, risk standard). It adds two guide JSON files, their two imports and list entries in `guides.ts`, and test cases for them. Size is about 5 lines of logic plus data. It depends on SGS-280 and covers M21.1 and M21.2. No diagram is required, and there are no open questions.

Read at `origin/main` 2c28757. SGS-280 has no branch, so its end state comes from its ticket. Both guide sources answered on 2027-01-01 (the aoe4guides API for the Eco Wing guide, the macromindgg page for 3-4 TC).

## What the implementer should know

Both are in Scope:

- The Eco Wing guide lists only its opening house, so houses stay automatic. With automatic houses off, supply 20 cannot hold its 21 villagers and the scout. The 3-4 TC guide lists its houses, so it sets `autoHouses: false`.
- The Eco Wing guide has no mill but researches Fresh Foodstuffs, so the added mill goes in `choices`.

## Lint

One warning stands, `review-only` on the transcription criterion. Whether a build follows an external web page cannot be tested. The checkpoints, inputs, problems, reachability and stuck steps each have a testable criterion.

## Overlap with other tickets

- Outline B also adds lines to `guides.ts` and will likely add cases to `guides.test.ts`. No dependency is set: B was being written at the same time, and the plan runs B and C in parallel because the conflict is a few appended lines. The rule for same-file siblings would have the later of the two depend on the other, so the manager should check `ticket-lint.py --graph` once B's row exists.
- SGS-283 (outline D) edits the root README, the library README and `ARCHITECTURE.md`. This ticket changes no docs, and the lint prints no `sibling-overlap` against it.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-282-abbasid-guides.md
risk: standard
questions: 0
