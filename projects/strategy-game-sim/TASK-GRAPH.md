# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-267 | Cost effects and tech effect overrides | M19 | M19.2,M19.5 | | high | | | | | draft | | | tickets/SGS-267-cost-effects.md |
| SGS-266 | Wing age-up | M19 | M19.1,M19.5 | | high | | | | | draft | | | tickets/SGS-266-wing-age-up.md |
