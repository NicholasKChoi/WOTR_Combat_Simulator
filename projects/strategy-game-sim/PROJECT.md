---
# Project profile for code-factory. Created by /code-factory:new-project.

slug: strategy-game-sim
title: Strategy Game Simulator
idPrefix: SGS                     # ticket ids are <idPrefix>-<NNN>
branchPrefix: sgs                 # task branches are <branchPrefix>-<nnn>-<slug>
owner: "Nick Choi (NicholasKChoi)"
components:                       # bounded list of components tickets may name
  - site                          # landing page, Layout, shared utils and styles
  - wotr-combat-simulator
  - starcraft-helper
  - aoe4-build-order

stackMarker: cf-stack
reworkCap: 3
respecThreshold: 2
questionBoard: true               # unattended modes file owner questions on QUESTIONS.md (Discord bot)
driveOnAnswer: true               # an owner answer starts scripts/drive-loop.sh
maxOpenQuestions: 5               # board items open at once; board.py queues the rest (handoffs and repros
                                  #   always post), and stages size their questions to the free slots;
                                  #   none or 0: no cap
questionBot: auto                 # auto: the manager, file, and drive start the bot; manual: the owner runs
                                  #   the bot and none of those commands starts it
designQuestions: chat             # board: milestone stages 0 criteria to 2b design questions ask per
                                  #   questionBoard; chat: they ask in chat, and a drive stops before them

strongModelTriggers:                # docs, data snapshots, dependency/config upgrades, dead-code deletion, UI styling, test-only: not triggers alone
  - changes combat or simulation rules, dice, casualties, RNG, or battle/series loop behavior (what a run computes)
  - changes shared or mutable state, or the order of operations a result depends on (W2, A3)
  - changes an existing public schema, API request/response, or cross-component contract that current callers depend on (/api/fight, shared types); a new contract the design already specifies with exact names does not count
  - changes a bound or cap that enforces S3, H1, or A2
  - estimated over 250 lines of business logic (UI components, tests, OpenAPI/schema JSON, and data excluded)
---

# Project notes

- The whole repo is in scope except `golang/` (legacy prototype, not deployed).
- Each app owns its purpose and rules in its own design doc under `docs/`. CONTEXT.md lists them.
- Field references for discovery (milestone scan, UX/UI inspiration): `references/field-*.md` in this project dir (owner, 2026-12-14).


## Purpose

A small site of independent apps that help with strategy games. Each app models one part of a game
with randomness, either to estimate odds or to make fair random picks. A landing page routes to each app.

- **WOTR Combat Simulator.** It estimates battle outcomes in *War of the Ring*. Combat odds depend on
  how the armies change from round to round, so they're hard to work out exactly. The app runs a battle
  N times and reports how often each outcome occurs. Status: unfinished; it runs one battle today.
- **StarCraft Helper.** (Frozen: no changes in this project.) It handles matchmaking for a small group of friends: random 1v1 pairings, and
  a map from the current pool that skips maps players have struck.
- **AoE4 Build Order Simulator.** It simulates an *Age of Empires IV* build order step by step
  (villager production, gathering, building, age-ups) to estimate macro timings. English only at first (owner, 2026-10-29: simpler than Ottomans).
  Status: new.

## Open questions

None.

## Decisions

- A backlog item the owner tags `(standalone chore)` stays a Chore even when it adds small visible UI text (owner 2026-11-18, Q138); the spec-gate and review do not bounce it for changing visible behavior.
- The PR for the M21 number corrections (outline E) is never auto-merged: its gate judgment for Auto-merge is `fail` until the owner has checked the prebuilt builds on its preview (owner 2027-01-01). Other M21 PRs auto-merge per REPO.md.

## Out of scope

- WOTR character and Nazgul leadership (a later milestone).
- WOTR extensibility (owner, 2026-10-28): leave seams for later termination rules (max rounds, retreat)
  without building them. The battle splits into a per-round step and a loop with a stop check; `Battle`
  takes an options argument (empty in M1); the response and OpenAPI spec allow outcome kinds beyond
  attacker, defender, and tie. Max rounds itself is a later ticket.
