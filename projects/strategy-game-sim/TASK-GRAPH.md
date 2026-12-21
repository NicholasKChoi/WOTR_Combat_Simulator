# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-258 | Abbasid game data: snapshot and overlay, refresh and freshness for every civ, CivId widened | M18 | M18.1,M18.2,M18.5 | | standard | | | sgs-258-abbasid-data | b5335a5a8ced9b653585abfbb8809b17fcd5a25c | integrated | 1 | 264 | tickets/SGS-258-abbasid-data.md |
| SGS-260 | The civ: paste line, search templates and the search CLI by civ, English text unchanged | M18 | M18.3,M18.5 | | high | SGS-258 | | sgs-260-civ-paste-line | 338855d634794ccb87bc5b6240dea32e637cbc09 | integrated | | 266 | tickets/SGS-260-civ-paste-line.md |
| SGS-259 | Per-civ catalog in the API routes, simulate by the build civ, wing age-up rejected, OpenAPI 2.12.0 | M18 | M18.2,M18.4,M18.5 | | high | SGS-258 | | sgs-259-civ-catalog-api | cdc68f144149ff90b5475f9f8b1ff32ce493925f | integrated | | 265 | tickets/SGS-259-civ-catalog-api.md |
| SGS-261 | Page civ picker, per-civ page catalogs, mixed-civ sets, UI doc | M18 | M18.3,M18.5 | | standard | SGS-258,SGS-259,SGS-260 | | sgs-261-page-civ-picker | 243d6fcf753db770a47f697c088f0bcdeb1cf8a3 | needs_spec | 2 | | tickets/SGS-261-page-civ-picker.md |
| SGS-263 | Playwright civ spec, acceptance helper by civ, ARCHITECTURE.md two civs | M18 | M18.5 | | low | SGS-261 | | | | spec_ready | | | tickets/SGS-263-civ-playwright.md |
| SGS-262 | Ship the Abbasid Dark Age build and run each shipped build on its own civ data in tests | M18 | M18.4,M18.5 | | standard | SGS-261,SGS-263 | | | | spec_ready | | | tickets/SGS-262-abbasid-dark-age-build.md |
