# SGS-250 ticket report 3 (re-spec 1)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-250-example-search-templates.md

## Summary

"Ship the two example search templates and check them against the hand search and the guides". Component aoe4-build-order, Type Feature (launch and written), M16, risk standard. Depends on SGS-246 and SGS-248 (SGS-248 depends on SGS-247). No library code changes: two templates, `examples.test.ts` and the data README.

Both open questions are answered from the macromindgg english-2-tc page (`reports/SGS-250-research-2.md`) and are deleted. Open questions is now `none`.

## What changed

**Scope 2 records the guide facts.**
- v13 is the first stone villager. The camp builder and 3 sheep villagers mine stone (4 miners).
- v14 is the first wood villager.
- Feudal is reached at 4:45. TC2 is placed at 4:55 by 8 wood villagers on the deer.
- The barracks goes up at 7:15. The guide names no mill.
- The rally rule is taken from `docs/aoe4-build-order.md` "Ordering and triggers": `at N vils rally` routes villager N+1 onward.

**The mapping onto the holes is a table in the ticket.**
- `F 10`: the stone rally is at `{F+G}` = 12 vils, with G = 2 fixed.
- `S 4`: one rallied miner plus the moved sheep villagers.
- `D 8`.
- `B 420`: the guide's 7:15 (435 s) is not in the list; 420 is the nearest value in it.
- `W 14`: the guide names no mill, so this is the hand-best value.
- `R 6`, `farms 6`, `barracks 1`, `R2 4`: not in the guide, so these are the hand-best values.
- The start therefore differs from the hand-best point (`F 7`, `S 5`, `D 7`) in `F`, `S` and `D`. The "start differs" criterion stays, now with the 2TC values.

**Body change.** The `twoTC` body rallied all `S` stone miners. The guide rallies one villager and moves 3 from sheep, and no existing line can express that. The shipped body now:
- rallies one villager to stone;
- moves the wood rally to `at {F+G+1} vils`;
- adds `move {S-1} sheep to stone` after the stone mining-camp step.

`S-1` is at least 2, so the move needs no `#if`. `F` ≥ 6 > 4, so every grid point has enough sheep villagers for the move to start. The hole lists and the hand-best literals are unchanged. The hand-best point is still checked for validity under the new body by the existing criterion. Under this body the hand-best's `S 5` means 1 rallied plus 4 moved miners.

**Guide steps left unexpressed**, listed in Scope 2 and required in the README entry:
- The 3 sheep villagers sent to wood at 3:00. A fixed count would leave too few sheep villagers at low-`F` grid points, and the stall rule would then reject those candidates.
- The Abbey builders going to wood. The body has no later step that puts villagers on gold, and the tail's longbowmen need gold.
- The stone miners leaving at 4:50 rather than once 300 stone is banked.
- The food and gold moves from 5:20 on, the farm ring, The White Tower and Castle Age.

**Criteria.**
- Guide start (respec 1): the exact 2TC start is now stated.
- New 2TC stone-miner criterion (respec 1), checked for each `S` in its list. The sheep-to-stone move moves `S-1` villagers and completes, and the peak of `gatherers.stone` equals `S`. It fails for:
  - the old all-rally body;
  - a fixed move count;
  - a wood rally left at `{F+G+S}`.
- 2TC guide checks (respec 1): TC2 `startedAt` must be within 30 s of 4:55 (`|startedAt - 295| <= 30`). The test cites the page and its 30 Nov 2026 update (Scope 3).

**Diagrams:** none. The change is data and tests in one component.

## Overlaps and lint

- `ticket-lint --graph --spec` prints no errors. The remaining warnings are the same set as report 1:
  - `sibling-overlap` with SGS-249 on `data/aoe4-build-order/README.md`. It stands because SGS-249 lists that README only under Out of scope and edits other docs, so the two tickets can run in parallel.
  - `code-search` on four criteria. These are false positives: the criteria name template paths, test commands and a `lib/.../search/` directory, not code searches.
  - `review-only` on the data README criterion. That criterion covers a doc, so a review-checked form is allowed.
- A path error on the research report was fixed: the Scope mention is no longer a backticked repo path.
- Searches: the new body lines are in a new data file, and no existing test or doc describes them. The test and doc search results in Scope "Searches run" still hold.
- No scratch checkout was made.
- No branch work exists yet: the ticket is still `draft`, with no branch.

## Risks left to the implementer

- Whether the hand-best point stays unrejected under the changed 2TC body. The existing hand-best-valid criterion catches this.
- Whether the search reaches the hand-best score and TC2 at 4:55 ± 30 s within the 60 s budget.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-250-example-search-templates.md
risk: standard
questions: 0
