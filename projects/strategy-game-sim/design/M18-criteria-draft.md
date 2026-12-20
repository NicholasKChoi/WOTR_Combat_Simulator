# M18 criteria draft (unlocked session, 2026-12-19)

Draft only. Not yet in MILESTONES.md: it moves there, with the owner's edits, in a locked manager
step (stage `0 criteria`), so this session does not race the M17 drive loop's writes.

## M18: AoE4 second civ: multi-civ plumbing with Abbasid data

**Outcome:** A build carries its civ end to end (paste text, JSON, API, saves, sets, links, search
templates, the page), and the owner can pick Abbasid and simulate a Dark Age Abbasid build on the
same game patch as English. Abbasid's own rules (wing age-up, economy, Golden Age) are M19.

Source: BACKLOG item (owner via session, 2026-12-15). Owner decisions 2026-12-19 (chat): split the
plumbing (M18) from the Abbasid rules (M19); the civ goes in an optional `civ:` paste line plus a
page picker; Golden Age eco tiers with an influence-fraction input (M19); reference check Eco Wing
2TC within 15 s (M19).

### Exit criteria (draft; M18 approved by the owner in chat 2026-12-19)

| id | criterion | kind |
|----|-----------|------|
| M18.1 | Abbasid game data: an aoe4world snapshot `abbasid.json` at the same patch as English and a `rules/abbasid.json` overlay (starting state, supply); the refresh script and the data-freshness check cover both civs | code |
| M18.2 | `CivId` is `english \| abbasid` in the model, loader, catalog, validation, simulate API (which picks data by the build's civ) and OpenAPI; each saved record's `dataPatch` comes from its own civ's snapshot; English results are unchanged | code |
| M18.3 | Civ choice: an optional first paste line `civ: <id>` (absent means english, so existing builds, links and templates are unchanged) round-trips with the JSON `civ`; the page has a civ picker for a new build; saved builds, named builds, sets and links keep the civ; a set may mix civs; build-search templates take the same line | code |
| M18.4 | A Dark Age Abbasid build (villagers, House of Wisdom, houses, Mill on berries, gathering) simulates; a wing age-up step is rejected with a named "not modeled yet" error rather than a wrong result, until M19 | code |
| M18.5 | `docs/aoe4-build-order*.md`, ARCHITECTURE.md and the OpenAPI describe two civs; unit tests cover civ round-trips and per-civ data loading; Playwright covers picking Abbasid and simulating a build | code |
| M18.6 | Owner checks the changes on the PR previews and then production | evidence |

## M19: AoE4 Abbasid rules: wing age-up, economy, Golden Age (draft, after M18)

| id | criterion | kind |
|----|-----------|------|
| M19.1 | Wing age-up: researching a House of Wisdom wing in Ages I-III advances the age, each wing at most once, one per age; the Age IV wing unlocks techs only. Age waits, the age-up step kind, chart age markers and age-up times treat a wing like a landmark; English unchanged | code |
| M19.2 | Abbasid economy: wing-gated techs need their wing, Fresh Foodstuffs, Fertile Crescent (as a wood discount; the snapshot codes it as food), berry bonuses and the orchard, no boar for villagers, the Military wing's free units | code |
| M19.3 | Golden Age tiers 10 (+15% gather) and 20 (+20% construction): completed buildings times an in-influence fraction input (default 100%); combat tiers ignored | code |
| M19.4 | Reference check: the aoe4guides Eco Wing 2TC build ships and simulates with Feudal within 15 s of the guide and its villager count | code |
| M19.5 | Docs and unit tests for the above; owner checks previews and production | code, evidence |

### Key facts

- **English is assumed in many places.** `CivId = 'english'` (`lib/aoe4-build-order/model.ts:5`). The single-civ assumption shows up in:
  - `englishCatalog()` and its API callers;
  - `loadGameData('english')` in the simulate API, the page and `scripts/build-search.ts`;
  - the paste parser, which injects `civ: 'english'` (`parse-text.ts:322`);
  - the OpenAPI `CivId` enum;
  - the edges spec, which asserts that a non-English civ is `unknown-id`.
- **The seams exist.** `loadGameData(civ)` and `CIV_RULES` are already keyed by civ, and English's specifics are data rows.
- **Age-up today.** Only a landmark completing advances the age (`simulate.ts:480-493`). A wing is a *technology* at `house-of-wisdom` (class `age_up_upgrade`). The data has no "once per wing" or "one per age" rule.
- **Wing cost.** Wing-N costs 400f/200g, 1200f/600g, 2400f/1200g, 2400f/1200g; each takes 100 s. The House of Wisdom costs 50 wood and has a wrong `age: 2` field.
- **Golden Age.** Tiers by the number of buildings in House of Wisdom influence: 10 gives +15% gather, 20 gives +20% construction, then three combat tiers. The data has empty `effects`.
- **Data quirk.** Fertile Crescent is coded as a food discount on wood-cost buildings, which looks like a data bug.
- **Reference builds** (aoe4guides):
  - Eco Wing 2TC: Feudal about 4:00, about 18 villagers.
  - Abba FC: Feudal click 2:30, Castle 7:09.
  - Beasty 1TC Admin Wing: Feudal about 4:00.
