# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-267 | Cost effects and tech effect overrides | M19 | M19.2,M19.5 | | high | SGS-266 | | sgs-267-cost-effects | fc8d83d75001fc74b1cc5a73fd152dd01c0108e4 | integrated | 1 | 273 | tickets/SGS-267-cost-effects.md |
| SGS-266 | Wing age-up | M19 | M19.1,M19.5 | | high | | | sgs-266-wing-age-up | ff9a156d817939c3103c8f7c1c6bb11ee622a7ad | integrated | | 272 | tickets/SGS-266-wing-age-up.md |
| SGS-269 | Abbasid berry bonuses and no boar | M19 | M19.2,M19.5 | | standard | SGS-266 | | sgs-269-berries-no-boar | a8575d8b67080684bfc903c834c0064e9e2ff10c | needs_review | 1 | 275 | tickets/SGS-269-berries-no-boar.md |
| SGS-270 | Abbasid Golden Age and orchard | M19 | M19.2,M19.3,M19.5 | | high | SGS-266 | | sgs-270-golden-age-orchard | 5fd8a639ace0abe64073eb5c4694cdb0640b124c | in_review | 1 | 276 | tickets/SGS-270-golden-age-orchard.md |
| SGS-268 | Wing-gated techs and Military Wing grants | M19 | M19.2,M19.5 | | high | SGS-266 | | sgs-268-wing-gating-grants | 9abcd325ad84e4f8796e95ef6f27ad3eec7f6b80 | integrated | 1 | 274 | tickets/SGS-268-wing-gating-grants.md |
| SGS-271 | Eco Wing 2TC reference build | M19 | M19.4,M19.5 | | standard | SGS-266,SGS-267,SGS-268,SGS-269,SGS-270 | | | | spec_ready | | | tickets/SGS-271-eco-wing-2tc-reference.md |
