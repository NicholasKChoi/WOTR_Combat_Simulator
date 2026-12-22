# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-261 | Page civ picker, per-civ page catalogs, mixed-civ sets, UI doc | M18 | M18.3,M18.5 | | standard | SGS-258,SGS-259,SGS-260 | | sgs-261-page-civ-picker | e238161019aeff8c5f3fe3ec79aed251cb7ee3da | integrated | 3 | 268 | tickets/SGS-261-page-civ-picker.md |
| SGS-263 | Playwright civ spec, acceptance helper by civ, ARCHITECTURE.md two civs | M18 | M18.5 | | low | SGS-261 | | sgs-263-civ-playwright | 955c97bfb706255a374d7c114267da7874876fb4 | integrated | | 269 | tickets/SGS-263-civ-playwright.md |
| SGS-262 | Ship the Abbasid Dark Age build and run each shipped build on its own civ data in tests | M18 | M18.4,M18.5 | | standard | SGS-261,SGS-263 | | sgs-262-abbasid-dark-age-build | 19eb2b5172c74a4daa2aa00185d85fa8cbb871e4 | in_review | | 270 | tickets/SGS-262-abbasid-dark-age-build.md |
| SGS-265 | Fix README production floors sentence: English builds only | none | none | | low | SGS-262 | | | | spec_ready | | | tickets/SGS-265-readme-production-floors-english-only.md |
