# SGS-282 spec-gate

Read at `origin/main` (2c28757). SGS-280 is `draft` with no branch, so its guide format and comparison were read from its ticket and design/M21.md.

## Checked

- Ticket lint: one `review-only` warning (criterion 4), judged under Notes.
- Eco Wing API (read today): Season 11; 2:10 wing, 3:56 step with 17 villagers and 5 on stone, 4:35 Town Center with 21 villagers, no mill listed. These match Scope.
- 3-4 TC page (read today): patch 17.0; the times and villager counts of the checkpoints match Scope. The checkpoint counts of six and fourteen match design "Layouts".
- Game data: Fresh Foodstuffs is researched at a mill; Military Wing after Castle costs 2400 food and 1200 gold.
- A rough draft of the 3-4 TC build was run on the base engine in a scratch checkout (evidence for the gap below, not a fixture).

## Notes

- Criterion 4 (lint warning): fidelity to a live external page and the wording of `notExpressed` and `choices` cannot be proven by a test, so the reviewer-confirmed form is acceptable.
- The 3-4 TC guide's 2nd Town Center also takes builders from stone and wood ("8 stone + 2 wood"). "Each later Town Center" in Scope should be read as every Town Center the build makes.
- The 3-4 TC page says farms go by the mill when sheep run out. In the draft run, sheep ran out at about 9:37, so the farm steps matter to the later checkpoints.

## Spec gaps

- Acceptance criteria 3 / Scope "Both files" - "no step of the build is left waiting or never armed at the end of the comparison run" conflicts with "every step of the live page, and stops where the guide stops" for `abbasid-3-4-tc`. The page's last line is "Make villagers from all town centers up to 100, then the Military Wing". The run ends at 1000 s (largest `at` 700 + 300), the design's trial reaches Castle only at 13:19 (799 s), and Military Wing then needs 2400 food and 1200 gold after up to 100 villagers. A draft run on the base engine had 99 villagers at 1000 s, so a step gated on 100 villagers never armed. This depends on the transcription, so it is a strong risk rather than a proof - an implementer would have to guess whether to drop the Military Wing, move it to `notExpressed` (meant for what the format cannot express), or bend the build's triggers so it starts in time, which the ticket forbids for checkpoints - proposed fix: keep the step in the build, and limit the waiting or never-armed clause to the steps the guide places up to its last checkpoint (11:40 for `abbasid-3-4-tc`), stating that the steps for the guide's closing line after it (the stop at 100 villagers and the Military Wing) may end the run waiting or never armed.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
