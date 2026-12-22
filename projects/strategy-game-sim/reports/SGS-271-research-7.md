# SGS-271 research 7 (frame): mill step in the Eco Wing 2TC build

Question: may the Eco Wing 2TC reference build carry a mill step the supplied guide list lacks, and if so when?
Depth frame: facts come from the review (SGS-271-review-6.md) and ticket as passed; nothing new gathered.

## Options
- A) Keep the mill right after the house (berry villager builds it) - Fresh Foodstuffs and the second TC work; guide list gains one step; position is the implementer's choice.
- B) Keep the mill at another point the owner names - same, but owner picks timing; needs a reply with the point.
- C) Drop the mill and Fresh Foodstuffs - matches the guide list exactly; review says the second TC still waits.

## Recommendation
A: the mill is required (Fresh Foodstuffs is produced only by the mill), Feudal stays 241.07 s with 18 villagers either way, and dropping it does not fix the second TC.

## Unknowns
Whether the real guide builds the mill earlier or later (owner knowledge only).

## Sources
- reports/SGS-271-review-6.md (spec gap), tickets/SGS-271-eco-wing-2tc-reference.md
- decided.py: M19 design keeps Fresh Foodstuffs at -40% and the orchard gives the first mill 800 food on berries.

## Board item

links: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/blob/cabfc3505c0eb93eb126b259fa931bd5696b775d/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md

## Q?: Eco Wing 2TC build: may it add a mill the guide lacks? Yes: mill goes in right after the house
kind: decision
blocks: SGS-271
options: A) Yes, mill right after the house: second TC and Fresh Foodstuffs work | B) Yes, but at another point you name in a reply: same, your timing | C) No, drop the mill and Fresh Foodstuffs: second TC still waits
recommendation: A: the mill is needed, Feudal is the same 241.07 s either way, and dropping it does not unblock the second TC
research: reports/SGS-271-research-7.md
links: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/blob/cabfc3505c0eb93eb126b259fa931bd5696b775d/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md

Only you know whether the real guide builds a mill, and the ticket allows only steps from the guide's list; the Eco Wing 2TC reference build waits on this.
Decided so far: Fresh Foodstuffs keeps its data discount of 40% (owner).
Decided so far: The first mill gets 800 food on the berry stock instead of per-bush placement.
- The build has a "mill from a berry villager, then berry" step the guide list does not. Fresh Foodstuffs is produced only by the mill, so without it that tech and the second Town Center get stuck.
- Feudal lands at 241.07 s with 18 villagers whether or not the mill is there.
- The mill's spot (right after the house) was the builder's own choice, not the guide's.

### Answer
