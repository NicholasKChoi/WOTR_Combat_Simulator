# SGS-284 implementer, rework 1 (text)

- Ticket: SGS-284
- Branch: `sgs-284-fit-gather-and-walk-numbers`
- Tip: `91b85546793540670dc05bbf9ead019d8575fe96` (one commit on top of `6acc5a5`, author and committer NicholasKChoi <choinickolas@gmail.com>, not pushed)
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-284-fit-gather-and-walk-numbers`

The four Required-fixes replacements are applied exactly. Nothing else changed. I found no other sentence in the branch's diff that repeats one of the corrected claims: I searched the repo (without `node_modules` and `.next`) for the old wording, and the branch's added lines for "idle", "wood rate", "20 s" and "pause".

The ticket's four Rework boxes are not ticked: the instruction was to change only the replacement texts, so I did not edit the ticket file.

## Files touched

- `data/aoe4-build-order/guides/english-2tc.json`: `villagers-50` exception `reason`.
- `data/aoe4-build-order/guides/abbasid-3-4-tc.json`: `villagers-44` exception `reason`.
- `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json`: `second-town-center` exception `reason`.
- `data/aoe4-build-order/README.md`: the sentence on villager wood rates in the patch notes, wrapped as the file does.

## Tests run

- `npm test`: 156 files passed, 1 skipped; 5210 tests passed, 2 skipped (the review report names these as the live Blob tests, a listed tooling gap).
- No test added or edited. No acceptance spec added, edited or run.

## Pre-existing tests edited

none

## Doc claims

The texts are the review's, verbatim. Their facts were checked by the review (`reports/SGS-284-review-6.md`, findings 1 to 4, and its scratch run); I did not re-derive them.

- "After Feudal the run's Town Centers pause villagers only for the 20 s one of them researches Textiles, without the other pauses of a played game" (finding 1: 53 villagers at 11:00, 54 without the research).
- "The guide adds 15 villagers in the 1:25 since 7:15, and its three Town Centers at 20 s a villager make about 13; the run makes 11, with its third Town Center done 0:20 later than the guide's" (finding 2).
- "The build starts the Town Center at the 21 villagers the guide counts at 4:35, but one Town Center making a villager every 20 s has 19 by then and 21 at 5:00, and the run makes its 13th about 8 s late because the Economic Wing takes its food" (finding 3).
- "The villager wood rates in those notes, 0.65 to 0.63 in 13.1.4420 and 0.63 to 0.60 in 15.1.6970, are listed for the Knights Templar only." (finding 4: the patch notes at commit 6ac2091).

## Pinned outputs

none new

## Mutation checks

`at 91b85546793540670dc05bbf9ead019d8575fe96 9d8894d1f8a27fd9`

No test file changed, and the hash equals the one in `reports/SGS-284-implementer-5.md`, so its table stands and no new break was run. `mutation-items.py check` exits 0 at this tip against that report.

## Codegen, build, lint

- `commands.codegen` is empty.
- `npx tsc --noEmit && npm run lint:dup`: passed, 0 clones.
- `npm run guide-check`: exit 0.
- `npx next build`: completed.

## Invariant check

- A1 upheld: only exception `reason` strings and README prose changed; no game number or `value` moved.
- A2, A3: no engine change.

## Unverified assumptions added to the ticket

none

## Defects fixed in code this ticket adds or changes

The four text defects above; no code defect.

## Out-of-scope findings

none

## Verdict
verdict: needs_review
tip: 91b85546793540670dc05bbf9ead019d8575fe96
