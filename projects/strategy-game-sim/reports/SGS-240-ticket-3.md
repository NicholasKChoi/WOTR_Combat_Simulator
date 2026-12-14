# SGS-240 ticket, re-spec 1

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-240-snapshot-refresh-17-1.md

## Summary

"Refresh the English snapshot to patch 17.1.12388" (aoe4-build-order, M15, high risk). It depends on SGS-239. The business-logic size is about 10 lines: a README statement and two test pins. The ticket also adds one new test file of about 80 lines and the regenerated `english.json`, which is data. I folded all four spec gaps from SGS-240-spec-gate-2 into it.

- **Gap 1 (item 16, no test proves timings unchanged):** a new test file, `lib/aoe4-build-order/snapshot-change.test.ts`, holds two tests.
  - **Class-reader test.** It takes monk-3 and arrowslits-2 and compares each shipped entry with a copy that has the design's 17.1 class change undone. The comparison runs through the engine's own exported readers: `researchMarkerKind`, `isLandmark`, and `modifiedValue` for every `SUPPORTED_EFFECT_PROPERTIES` property, with every technology effect and every overlay effect active, at every age and for each producer.
  - **Unread-fields test.** It simulates every prebuilt build twice: on the shipped data, and on that data with `productionVariations`, `weapons` and `description` removed from every entry. The two results must be deep-equal.
  - **Fails at the base.** Each test first asserts a 17.1 condition taken from the design: the monk-3 and arrowslits-2 classes, and the 36 food / 45 wood cost of the council-hall longbowman-2. Neither condition holds at the base.
  - **Mutation criteria.** One adds a `productionSpeed` selector that names `land_military`. One makes `researchMarkerKind` read `scar_rogue_exclude`. One makes production read `productionVariations`.
- **Gap 2 (item 2, report-only diff check):** criterion 3 is now a set the implementer computes. It is the `(kind, id, field)` set between the base file and the regenerated file, plus any ids found in only one of them. It must equal the design's 16-triple list in Scope exactly, and any difference in either direction stops the ticket with a spec gap. Context and Scope now say `classes` is read by the simulator and is covered by the class-reader test.
- **Gap 3 (mechanical):** the README step 5 addition now names what each refresh updates: the patch statement, the `source.patch` and `source.commit` pins in `data.acceptance.test.ts`, and the change list in `snapshot-change.test.ts`. Criterion 8 checks this.
- **Gap 4 (mechanical):** Scope says README step 4 stays as written, and criterion 8 checks it.

**Root cause.** The earlier version did not trace who reads `classes`. I did: `markers.ts` `researchMarkerKind`, `landmarks.ts` `isLandmark`, and `effects.ts` `selects`, reached through `modifiedValue` from `simulate.ts` and `gather.ts`. The rules files and `civ-rules.ts` do not read it. Nothing in the code reads `productionVariations`, `weapons` or `description`. No selector in the base snapshot or in `rules/english.json` names `land_military`, `find_non_siege_land_military` or `scar_rogue_exclude`, so the new tests pass at the tip as designed.

**Diagrams:** none. One component, outside the core loop; the ticket says no diagram is required.

**Open questions:** none.

**Overlap:**
- SGS-239 also edits `data/aoe4-build-order/README.md`. SGS-240 already depends on it. I re-read SGS-239 after its respec 1: its CLI is unchanged, so the refresh command in Scope still holds.
- `ticket-lint --graph` printed no `sibling-overlap` warning this run. Spec-gate saw one with SGS-241 on `english.json` and judged it read-only and harmless.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>` printed two path errors. Both were in the README bullet: the shortened `aoe4world/english.json` path, and the new test file not marked as new. I fixed both, and the rerun was clean with no errors and no warnings.

Searches run for items 2, 11 and 17:
- **Docs and code comments:** `17.0`, `12182`, `e89f01e`, `patch`, `data.acceptance.test`, `Refreshing the snapshot` and the step 4 `curl` line. The only hit is the data README, which Scope covers.
- **Tests:** none depends on the change other than the `data.acceptance.test.ts` source test, which Scope covers.
- **Rule exceptions:** none are added.

This is a high-risk ticket, so spec-gate runs the item self-check.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-240-snapshot-refresh-17-1.md
risk: high
questions: 0
