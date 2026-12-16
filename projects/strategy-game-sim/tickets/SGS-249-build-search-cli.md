# SGS-249: Add the `npm run build-search` runner with `--save`

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M16
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator: A3 (the printed log depends only on the template, seed and budget: no clock, no randomness in the runner), A1 (the runner holds no game numbers; the save name cap is the app's `SAVED_NAME_MAX_CHARS`, imported), S3 (the new `--budget` input is capped 1..20000 before the search runs); A2 is not touched. All adjacent by path (`lib/aoe4-build-order/**`).
- **Unverified assumptions**: the live site answers an unauthenticated JSON POST from a non-browser client (no cookie, no `Origin` header) with 201 and the `CreateNamedBuildResponse` body, and its per-client rate limit accepts it (read in `pages/api/aoe4-build-order/named-builds/index.ts` and `createNamedBuildReply`: no origin check; a unit test can only stub `fetch`, so the live save is the owner's check in the plan's Human actions)
- **LOC estimate**: 200 (`search/cli-format.ts` ~130: argument parsing, candidate line, summary, rejection tally, save request and reply; the importable run function with injected IO ~40; `scripts/build-search.ts` ~30: file read, `process.argv`, stdout, `fetch`, exit; business logic only, tests and docs excluded)
- **Depends on**: SGS-246, SGS-248
- **On merge**: none
- **Source**: design/M16.md "CLI (M16.5)", "Behavior rules" rows `CLI`, "Defaults" (CLI runner), criteria M16.5 and the runner part of M16.7; plans/M16-20261215.md outline D, Design question 15 and Human actions (tsx)

## Context

M16 searches a build's free parameters with `searchBuilds` (SGS-248) over a parsed template (SGS-247), but nothing outside vitest can run TypeScript from the repo. This ticket adds the command `npm run build-search -- <template file>` that reads a template, runs the search, prints the log and the best build as paste text, and can POST the best build to the live site as a named build; it also adds `tsx` to run it, and the search doc that describes templates, scoring, the optimizer and the runner. SGS-246 is a dependency only because it also edits `lib/aoe4-build-order/README.md` (the event loop section; this ticket edits the module map).

## Scope

Names are the design's (design/M16.md, CLI contract). `parseSearchTemplate`, `SearchTemplate` (with `name`, `holes`, `durationSeconds`), `searchBuilds`, `SearchOptions`, `SearchOutcome`, `SearchCandidate`, `ScoreBreakdown` and `CandidateRejection` are the end state of SGS-247 and SGS-248; `SearchTemplate.name` is the empty string when the template has no `#search name`.

- `package.json` and `package-lock.json`: script `"build-search": "tsx scripts/build-search.ts"`; devDependency `tsx`, installed with `npm install --save-dev tsx` (caret range, as the other devDependencies; the lockfile changes with it).
- `lib/aoe4-build-order/search/cli-format.ts` (new). Browser-safe like the other `search/*` modules: no `node:*`, `fs`, `process` or React import. It exports, names left to the implementer:
  - argument parsing for `<template file> [--seed N] [--budget N] [--save [name]] [--site URL] [--quiet]` over an `argv` array, returning the options or a usage error message;
  - the per-candidate log line, the summary, and the tally of rejection kinds;
  - the save request and the save call, taking `fetch` as a parameter so tests stub it.
- A run function in the same directory (in `lib/aoe4-build-order/search/cli-format.ts`, or in a new sibling file the implementer names) that holds the whole flow with its input and output injected: reads the template through an injected reader, parses it, runs `searchBuilds`, writes through an injected writer, saves through an injected `fetch`, and returns the exit code. The game data is an injected input too (a `GameData` value from `lib/aoe4-build-order/data.ts`): the run function never calls `loadGameData` itself, and the one value it receives is what it passes to `parseSearchTemplate(text, data)`, to `searchBuilds(template, data, options)` and to `buildOrderCatalog(data)` for the save body. `scripts/build-search.ts` supplies `loadGameData('english')` (English is the only civ, design/M16.md "Templates"). Everything the design says about exit codes and output order is decided here, so tests exercise it without a process.
- `scripts/build-search.ts` (new): the only file that touches `process.argv`, `node:fs`, global `fetch`, stdout and `process.exit`, and the only caller of `loadGameData` in the runner. It wires those and `loadGameData('english')` into the run function and exits with its code. `tsconfig.json` includes `**/*.ts`, so `npx tsc --noEmit` type-checks it.
- Behavior (design contract; the decisions below are the ones it leaves open):
  - **Arguments.** Exactly one positional (the template path). `--seed` takes an integer. `--budget` takes an integer in 1..20000. `--save` takes an optional name: the next token is its name unless it starts with `--` or is absent. `--site` takes a URL. A usage error (no or two positionals, an unknown flag, a flag missing its value, a non-integer `--seed` or `--budget`, `--budget` outside 1..20000, a blank or over-100-character explicit `--save` name) prints a message and the usage and exits 2. `--seed` and `--budget` override the template's through `SearchOptions`. `--site` with no `--save` is accepted and unused.
  - **Template file.** A missing path, a directory or an unreadable file exits 2 naming the path. Template issues exit 1, each printed as `line N: message`, one per issue, nothing else searched.
  - **Output.** Unless `--quiet`, one log line per candidate as `onCandidate` reports it (so the lines appear while the search runs): the candidate index, its phase, every hole as `name=value` in declaration order, and either the score with its spend and float terms or the rejection (kind and its details, or the reason for an `invalid` candidate). Then the summary: the best point, the score terms (each spend term, the float penalty), each age time of the best candidate's `ages` (unreached shown as such), the number evaluated and why the search stopped, and the best build as paste text (`bestText`). `--quiet` prints the summary only.
  - **No best.** `best` is `null`: exit 3, no best text, and a tally of the rejection kinds across `candidates` (kind and count, most common first). A `--save` is not attempted.
  - **`--save`.** After the summary, POST to `<site>/api/aoe4-build-order/named-builds` (site default `https://wotr-combat-simulator-gamma.vercel.app`, a trailing slash on `--site` is dropped) a JSON body `{buildOrder: {...order, name}, durationSeconds}`: `order` is `textToBuildOrder(bestText, buildOrderCatalog(data))` of the best text with `data` the run function's injected game data, `durationSeconds` the template's, and `name` the `--save` name, else the template's `name`, else the template file's name (the last segment of the path, unchanged). A default name over `SAVED_NAME_MAX_CHARS` (from `saved-builds.ts`) is cut to that length. On 201 with a body that has the `CreateNamedBuildResponse` keys, print the link (the site plus the response's `path`, the page's `?n=<id>` link) and the edit secret, and exit 0. A non-201 reply, a body that does not have those keys, or a network error exits 4 after the summary, printing the HTTP status and body (and `Retry-After` when present) or the error. Each run posts once; the CLI never retries and writes nothing else.
  - **Exit 0** only when a best was found and any requested save succeeded.
- `docs/aoe4-build-order-search.md` (new): templates (holes, expressions, `#if`/`#repeat`, every `#search` directive with its default, the issue codes), scoring (spend terms, float penalty, age and stall constraints, rejection order, ties), the optimizer (ordering, cache, budget and the three stop reasons, determinism), and the runner (usage, flags, output, exit codes, `--save` target and its link). Rules come from design/M16.md and the SGS-247 and SGS-248 code; `skip after` is linked to the format doc, not restated. It names no example template (a later ticket ships them and links this doc).
- `ARCHITECTURE.md`: the `scripts/` row says a script is a plain `.mjs` that imports nothing from `lib/` and that a `.ts` script "gets its own ticket for how it runs"; both statements become untrue. Rewrite it so `.ts` scripts run with `tsx`, are type-checked by `tsc`, and may import from `lib/`, with `scripts/build-search.ts` as the example. Add a row (or extend one) for `lib/aoe4-build-order/search/` naming its modules and that they are browser-safe.
- `lib/aoe4-build-order/README.md`: a module map subsection for `search/*` (template, score, optimize, random, cli-format and the run function) with a link to the search doc. The module map statement that the HTTP handlers and data files are the only code outside this directory stays true; the new `scripts/build-search.ts` is named as the one entry point.
- `README.md`: the commands table gains a `npm run build-search -- <template>` row (what it does, what it needs: Node, network only for `--save`).

Searches run: no existing test pins `package.json` scripts, `ARCHITECTURE.md` or the module map (the only unit test that reads a README is `check-freshness.test.ts`, which reads the data README); no existing test asserts the absence of `scripts/*.ts`. Docs and comments that become untrue: the `scripts/` row of `ARCHITECTURE.md` (above). `README.md` lists every npm script and would be incomplete (above). `lib/aoe4-build-order/README.md` has no `search/` section, so none is contradicted. No rule exception is introduced.

**Out of scope:** the example templates and `examples.test.ts`, `data/aoe4-build-order/README.md` (all later ticket); the page search (M17); changing the named-builds route, `openapi.json` or any saved-build record; reading a template from stdin or a URL; updating an existing named build (`PUT`); the `lib/aoe4-build-order/README.md` event loop section (SGS-246); a time budget; progress output other than the per-candidate lines.

## Diagrams

The runner crosses components (CLI, search core, live site).

```mermaid
flowchart LR
  F[template file] -->|text| S[scripts/build-search.ts]
  S -->|argv, text, game data, IO| R[run function in search/]
  R -->|text| P[parseSearchTemplate]
  P -->|issues| R
  R -->|template, seed, budget| O[searchBuilds]
  O -->|each candidate| R
  R -->|log lines, summary| OUT[stdout]
  R -->|best text as named-build body| API[POST named-builds, live site]
  API -->|201 id, path, editSecret / error| R
  R -->|exit 0 / 1 / 2 / 3 / 4| S
```

## Acceptance criteria

- [ ] Arguments: the parser returns the template path, `--seed`, `--budget`, the `--save` name (present with no name, with a name, or absent), `--site` and `--quiet` for valid input; each usage error case is its own row and exits 2 through the run function: no positional, two positionals, an unknown flag, `--seed` or `--budget` missing a value or non-integer, `--budget` 0 and 20001 (1 and 20000 accepted), a blank `--save` name, a name over 100 characters. `--save` followed by another flag takes no name, `--save` followed by a plain token takes it as the name (a test fails if `--save` always or never consumes the next token).
- [ ] Template file: a missing path, a directory and an unreadable file each exit 2 with the path in the message and run no search; the reader is injected, so the cases need no real file.
- [ ] Template issues exit 1 with one `line N: message` per issue (two issues on different lines give two lines with their own numbers) and run no search.
- [ ] (respec 1) Game data: the run function uses only the `GameData` value it is given, for the template parse, the search and the save catalog. A test that injects a modified copy of the test game data (a change the template's outcome depends on, chosen by the implementer) sees the run's output or exit code follow the injected copy, not the unmodified data; a test fails if the run function loads its own data instead of using the injected value.
- [ ] (respec 1) Output: with a small real template (a short duration and a grid of a few points) and the same game data the neighbouring search tests use, injected into the run function, without `--quiet` every candidate of `outcome.candidates` has one log line, written in order, containing its index, its phase and every hole name and value, and a rejected candidate's line names its rejection kind; a log line is written before the search ends (a test fails if the lines are written only after `searchBuilds` returns). With `--quiet` no log line is written and the summary is still there. The summary contains the best point, the spend terms, the float penalty, each age entry (a never-reached age is shown as not reached), the evaluated count, the stop reason and `bestText`.
- [ ] Determinism of the output: two runs of the same template, seed and budget write the same text; a different `--seed` on a template where the optimizer's random choices run changes it; `--seed` and `--budget` override the template's (a test fails if the template's values win).
- [ ] No best: a template whose every candidate is rejected exits 3, prints no best text, prints each rejection kind present with its count, most common first, and with `--save` makes no `fetch` call.
- [ ] `--save` request: with a stubbed `fetch` the run posts once to `<site>/api/aoe4-build-order/named-builds` (the default site when `--site` is absent; a trailing slash on `--site` gives no double slash), method POST, JSON content type, a body whose `buildOrder` is `textToBuildOrder(bestText)`'s order plus `name`, and `durationSeconds` equal to the template's. The name is the `--save` name, else the template's `#search name`, else the template file's name; a default name longer than 100 characters is cut to 100, and a test fails if the explicit name is ignored when the template has one.
- [ ] `--save` reply: a 201 with `id`, `path`, `editSecret`, `revision` and `updatedAt` prints the site plus `path` and the edit secret and exits 0; a 400, a 413, a 429 with `Retry-After`, a 503, a 201 whose body lacks `editSecret`, and a `fetch` that rejects each exit 4 after the summary was printed, the status and body (and the `Retry-After` value) or the error text appearing in the output. A test fails if a 200 or a malformed 201 counts as success.
- [ ] Exit 0 requires both a best and, with `--save`, a successful save; a successful search with a failed save is exit 4, not 0.
- [ ] (rework 1) The entry point: one test starts `scripts/build-search.ts` as a child process with `node --import tsx` (the loader the `tsx` binary starts; the binary itself cannot start in the factory sandbox, which refuses its unix socket) on a small template file it writes, and sees exit 0 and the best text on stdout; a second run on a missing path sees exit 2 (a test fails if the script is not wired to the run function's exit code or `tsx` cannot load `lib/` imports and the game data JSON). The test sets its own timeout. Running `npm run build-search -- <template file>` through the installed binary is the owner's check.
- [ ] `npx tsc --noEmit` and `npm run lint:dup` pass, with `scripts/build-search.ts` included in the type-check; cases that differ only in input and expected value are rows of one `it.each` table; existing tests keep their expected values.
- [ ] Docs: `docs/aoe4-build-order-search.md` states every `#search` directive and its default, the issue codes, the score and constraint rules, the optimizer's stop reasons and the runner's flags, exit codes and `--save` target as the code implements them, and gives no timing or evaluation count as a measured result; no section of `ARCHITECTURE.md` still says scripts are plain `.mjs` that import nothing from `lib/` or that a `.ts` script gets its own ticket; `lib/aoe4-build-order/README.md` names each `search/*` module and links the search doc; `README.md` lists the command.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-15

- Underspecified: Scope never said where the run function gets the `GameData` that `parseSearchTemplate`, `searchBuilds` and the save catalog need, so an implementer could load it inside the run function and the output tests would not control it.
- Changed: Scope makes the game data an injected input of the run function, used for the parse, the search and the save catalog, with `scripts/build-search.ts` the only caller of `loadGameData('english')`; a new criterion proves the injection, and the Output criterion injects the test data; the diagram edge names it.
- Branch work: none exists (the ticket had not been started).

## Rework 1 - 2026-12-15 (review)

Source: reports/SGS-249-review-6.md; passed tips: none; bounced tip: 981f5e86b46e586d1bf90192fabe688404821915

### Required fixes

- [ ] lib/aoe4-build-order/search/cli-format.ts:9 - remove `BUDGET_RANGE`; export the budget bounds from `search/template.ts` (from `LIMITS.budget`) and import them in `cli-format.ts`; keep the message `--budget must be 1..20000, got N`.
- [ ] lib/aoe4-build-order/search/cli-format.ts:24 - remove the copied `parseInteger` pattern; export `INTEGER` (or an integer helper) from `search/template.ts` and use it.
- [ ] lib/aoe4-build-order/search/cli-format.ts:38 - validate the collected argument record with a zod schema: `seed` integer, `budget` integer in the shared bounds, `save.name` trimmed, non-blank and at most `SAVED_NAME_MAX_CHARS`, `site` trailing slashes dropped. Infer `CliOptions` with `z.infer`, and map the first issue to `{ ok: false, message }` so the existing messages and exit 2 stay. The token loop only tokenizes.
- [ ] lib/aoe4-build-order/search/cli-run.test.ts:374 - create the temp directory and template file in `beforeAll` and remove them in `afterAll` with `rmSync(directory, { recursive: true, force: true })`, as `build-store.test.ts:24-31` does.
- [ ] lib/aoe4-build-order/search/cli-run.test.ts:163 - add claim rows to the Mutation checks: `:163` "accepts --site without --save" (assertion `:165`), `:183` "exits 1" (assertion `:187`), `:201` "which the unmodified data cannot parse" (assertion `:204`), each with a break that fails that assertion.
- [ ] lib/aoe4-build-order/search/cli-run.test.ts:378 - no code change: keep the `node --import tsx` spawn; the criterion is restated to match.

## Rework 2 - 2026-12-15 (review)

Source: reports/SGS-249-review-8.md; passed tips: none; bounced tip: 59894c8def05f3b3a584f7b39ec0ea14ef87f89a

### Required fixes

- [ ] lib/aoe4-build-order/search/cli-run.test.ts:160 - no code change. In the next implementer report's Mutation checks, run a break against the current zod parser and record a row with the item's own failing assertion for each of these: `cli-run.test.ts:160` (e.g. `.max(BUDGET_LIMITS.max - 1` and `.min(BUDGET_LIMITS.min + 1`); `cli-run.test.ts:343` and the `:341` claim "exits 0"; the test items `cli-run.test.ts:387` (claims: exits 0, best build on stdout, through the script) and `cli-run.test.ts:393` (claim: exits 2 for a missing path) as claim rows at those lines; the `cli-format.test.ts:36-49` rows `the template path alone`, `--seed`, `a negative --seed`, `--budget at the lower bound`, `--budget at the upper bound`, `--quiet`, `--save with no name at the end`, `--site`; the `cli-format.test.ts:53-68` rows `no positional`, `only flags`, `--seed followed by a flag`, `a fractional --seed`, `a --seed with trailing letters` (rejected alternative: the refine as `Number.isSafeInteger(Number.parseInt(text, 10))`); the `cli-run.test.ts:135-146` rows `no positional`, `--seed with no value`, `a non-integer --seed`, `--budget with no value`, `a non-integer --budget`.
