# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-280 | Add the guide file format, the guide comparison and circularity check, and the ENG 1TC guide | M21 | M21.1,M21.2,M21.3 | aoe4-build-order | high | | | sgs-280-guide-format-and-comparison | df7dabb944badccdea2cbb7e9f49133df1d44139 | rework | 1 | | tickets/SGS-280-guide-format-and-comparison.md |
| SGS-283 | Add `npm run guide-check` with its report, exit codes and summary file | M21 | M21.3,M21.6 | aoe4-build-order | standard | SGS-280 | | | | spec_ready | | | tickets/SGS-283-guide-check-command.md |
| SGS-282 | Add the Abbasid Eco Wing 2TC and 3-4 TC guides | M21 | M21.1,M21.2 | aoe4-build-order | standard | SGS-280 | | | | spec_ready | | | tickets/SGS-282-abbasid-guides.md |
| SGS-281 | Add the English 2 TC and ENG 1TC Council Hall guides | M21 | M21.1,M21.2 | aoe4-build-order | standard | SGS-280,SGS-282 | | | | spec_ready | | | tickets/SGS-281-english-2tc-and-council-hall-guides.md |
| SGS-284 | Correct the gather and walk numbers from the calibration guides and hold every guide to its tolerance | M21 | M21.1,M21.4,M21.5,M21.6 | aoe4-build-order | high | SGS-281,SGS-282,SGS-283 | | | | spec_ready | | | tickets/SGS-284-fit-gather-and-walk-numbers.md |
| SGS-285 | Say in the help dialog and the docs how close the simulator is to published guides | M21 | M21.6 | aoe4-build-order | low | SGS-284 | | | | spec_ready | | | tickets/SGS-285-help-accuracy-section.md |
