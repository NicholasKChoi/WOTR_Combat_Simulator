# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-276 | Best score per hole value | M20 | M20.4,M20.6 | | standard | | | sgs-276-hole-best-scores | 887ba3fbcf88d61d83d59569dd5226e81e5e481b | awaiting_merge | | 284 | tickets/SGS-276-hole-best-scores.md |
| SGS-277 | Search template survives a reload | M20 | M20.5,M20.6 | | standard | | | sgs-277-search-template-storage | 0bad9f9cab0193428a0ffb6f8b2334bc894c16b4 | awaiting_merge | | 285 | tickets/SGS-277-search-template-storage.md |
