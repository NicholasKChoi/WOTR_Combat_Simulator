# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-284 | Correct the gather and walk numbers from the calibration guides and hold every guide to its tolerance | M21 | M21.1,M21.4,M21.5,M21.6 | aoe4-build-order | high | SGS-281,SGS-282,SGS-283 | | sgs-284-fit-gather-and-walk-numbers | 6c0100a78391584ccd815f21a722d9b5fd3d1472 | integrated | | 292 | tickets/SGS-284-fit-gather-and-walk-numbers.md |
| SGS-285 | Say in the help dialog and the docs how close the simulator is to published guides | M21 | M21.6 | aoe4-build-order | low | SGS-284 | | sgs-285-help-accuracy-section | | in_progress | | | tickets/SGS-285-help-accuracy-section.md |
