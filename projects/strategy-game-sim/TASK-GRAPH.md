# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-273 | Set listing API | M20 | M20.1,M20.6 | | high | | | sgs-273-set-listing-api | | needs_review | | | tickets/SGS-273-set-listing-api.md |
| SGS-275 | Hole uses and combination count | M20 | M20.3,M20.6 | | standard | | | sgs-275-hole-uses-combinations | | rework | | | tickets/SGS-275-hole-uses-combinations.md |
| SGS-276 | Best score per hole value | M20 | M20.4,M20.6 | | standard | | | sgs-276-hole-best-scores | | rework | | | tickets/SGS-276-hole-best-scores.md |
| SGS-277 | Search template survives a reload | M20 | M20.5,M20.6 | | standard | | | sgs-277-search-template-storage | | needs_spec | | | tickets/SGS-277-search-template-storage.md |
| SGS-274 | Remember opened sets, with Forget | M20 | M20.2,M20.6 | | standard | | | sgs-274-opened-sets | d6ff98ed7d5df4ecb3a6df37d90adad427613ea0 | needs_review | | | tickets/SGS-274-opened-sets.md |
| SGS-279 | Line marks after Apply and Add to set | M20 | M20.5,M20.6 | | standard | SGS-275 | | sgs-279-search-line-marks | | spec_ready | | | tickets/SGS-279-search-line-marks.md |
| SGS-278 | Browse sets dialog | M20 | M20.2,M20.6 | | standard | SGS-273,SGS-274 | | sgs-278-set-browser | | spec_ready | | | tickets/SGS-278-set-browser.md |
