# Strategy Game Simulator: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SGS-286 | Add the villagersAlive result series to the engine | M22 | M22.1 | aoe4-build-order | standard | | | | | needs_spec | | | tickets/SGS-286-engine-villagers-alive-series.md |
| SGS-287 | Parse the reference, grid, tolerance, protect and `score gain` template directives | M22 | M22.1,M22.3,M22.4 | aoe4-build-order | standard | | | | | ready | | | tickets/SGS-287-template-reference-directives.md |
| SGS-288 | Measure a candidate against the reference: behind rejection, gain score, optimizer steering | M22 | M22.1,M22.2,M22.3,M22.4 | aoe4-build-order | high | SGS-286,SGS-287 | | | | spec_ready | | | tickets/SGS-288-reference-behind-gain-steering.md |
| SGS-289 | Search form reference fields, page run that resolves the reference, and the reference loader | M22 | M22.5 | aoe4-build-order | standard | SGS-287,SGS-288 | | | | spec_ready | | | tickets/SGS-289-search-form-reference-run-loader.md |
| SGS-291 | Worker passes the reference text in and posts reference curves, row curves and least-behind rows | M22 | M22.5 | aoe4-build-order | standard | SGS-288,SGS-289 | | | | spec_ready | | | tickets/SGS-291-worker-reference-curves-least-behind.md |
| SGS-290 | CLI: load a `build` reference, print gain and behind, report the least-behind build, ship the sample template | M22 | M22.1,M22.2 | aoe4-build-order | standard | SGS-288,SGS-289,SGS-291 | | | | spec_ready | | | tickets/SGS-290-cli-reference-loading-output-sample-template.md |
| SGS-292 | Search view: reference controls, Behind and Gain columns, least-behind table, curve chart | M22 | M22.5 | aoe4-build-order | standard | SGS-291,SGS-290 | | | | spec_ready | | | tickets/SGS-292-search-view-reference-controls-behind-gain-curves.md |
| SGS-293 | Docs and help text: reference directive, behind, tolerance, protect, gain, villagersAlive | M22 | M22.6 | aoe4-build-order | low | SGS-290,SGS-292 | | | | spec_ready | | | tickets/SGS-293-docs-reference-directive-behind-gain-villagers-alive.md |
