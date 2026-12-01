# SGS-222: Add useSetRuns, the runs of the non-active set members

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M14
- **Priority**: high
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: an aborted `fetch` (through `postSimulation`) rejects or is ignored and never resolves into an applied result; the unit tests replace `fetch` and the `post` dependency with fakes
- **LOC estimate**: 120 (`use-set-runs.ts`: the pure controller plus the hook, and any helper exports `auto-run.ts` needs; tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: M14 criterion M14.2 (every member runs); design/M14.md Data flow (`useSetRuns` -> `/simulate`) and Behavior rules "open set" (member whose text no longer converts or whose run returns 400) and "member switch"; plan M14-20261201 outline U and Q9

## Context

Opening a set runs every member: the active member runs through `useAutoRun`, and the other members need their own runs for the compare table and the charts. Nothing at the base runs more than one build at a time, so this ticket adds a hook that runs the non-active members and reports each one's status and result by position. It is not wired into the page here; the open-set ticket does that.

## Scope

New file `components/apps/aoe4-build-order/use-set-runs.ts` and its test `use-set-runs.test.ts`. The only name fixed by design/M14.md is `useSetRuns`. Everything else below is a contract this ticket defines and the open-set ticket reads from the merged code.

**Shape (Q9 settlement).** The logic lives in an exported pure controller that holds the cache, the per-position statuses and the in-flight aborts, the way `createAutoRunController` in `components/apps/aoe4-build-order/auto-run.ts` does. `useSetRuns` is a thin wrapper like `use-auto-run.ts`: the controller is created in an effect, never during render, so the prerendered HTML and the first client render come from the empty initial state and nothing is posted before hydration; the member list is passed to the controller in an effect when it changes; the controller is disposed on unmount. The controller takes the same `post(request, signal)` dependency and `catalog` as `AutoRunDeps` (reuse that type), so the unit test drives it with a fake `post`.

**Input.** The non-active members, each `{position, name, text, durationSeconds}` or an unavailable member (a member whose build did not load) carrying its position. `position` is `1 | 2 | 3`, the member's place in the set; declare it here as that union (the shared `RunPosition` type does not exist yet, so do not import it). The list holds only the non-active members, so a position may be missing from it.

**Output.** For each position in the input, `{status: 'ok' | 'running' | 'unavailable' | 'failed', result}`, where `result` is the `SimulateResponse` when `status` is `ok` and `null` otherwise. A position not in the input has no entry.

**Rules.**

- Request building reuses `settledFields`/`durationError` from `auto-run.ts` (export what is missing there) instead of copying text conversion or duration bounds; do the same for reading a response outcome. `lint:dup` and the repo's copy rule apply. No debounce: member text is loaded, not typed, so a request starts as soon as a member needs one.
- Cache by text plus duration for the controller's whole life. Two members with the same text and duration share one request, and a member whose text and duration were already answered `ok` or `failed` by a 400 gets that answer without a new request. This covers switching the active member and switching back.
- A member whose text does not convert, or whose duration is not a whole number in the simulation bounds, is `failed` with no request. A member whose run answers HTTP 400 is `failed`, and that answer is cached; the rule keys on the status code, not the outcome kind: `readOutcome` in `auto-run.ts` returns `rejected` for a 400 with a parseable non-empty `issues` body but `failed` with `status: 400` for a 400 whose body is unparseable or empty, and both are cached (the controller reads the status from the `failed` outcome, so `readOutcome` stays shared and is exported). Any other non-2xx reply or a thrown error (network) is also `failed` but is not cached, so a later member list that still contains the member requests it again. An aborted request is not a failure.
- An unavailable member is `unavailable`, makes no request, and has `result` null.
- When the member list changes, a request whose text and duration no member still needs is aborted, and its late reply is dropped even when the `post` ignores its signal (staleness is by sequence, as in `auto-run.ts`, not by `AbortError`). A request some member still needs keeps running and is not restarted.
- A member's position is kept in the output even when an earlier position is unavailable or absent.
- Dispose aborts every in-flight request and drops later replies; after dispose the `onChange` callback is never called.
- `onChange` fires when an output entry changes, not on a member list that changes nothing.

**Docs.** Nothing in `docs/`, `README.md`, `ARCHITECTURE.md` or `lib/aoe4-build-order/README.md` describes this module; the open-set ticket owns the `ARCHITECTURE.md` rows. Searched for `useAutoRun`, `use-auto-run` and `auto-run.ts` in those files at the base: no hit, so exporting helpers from `auto-run.ts` makes no doc untrue. `auto-run.test.ts` and every other existing test keep their assertions.

**Out of scope:** page wiring, the active member's run (stays `useAutoRun`), `ChartRun`/`CompareRun` and `RunPosition`, the compare table, the charts, any request retry control, persisting runs, and any change to `/api/aoe4-build-order/simulate`.

`ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` are named above only to say this ticket does not edit them.

## Diagrams

Changes a state machine (per-member status); every transition the controller makes:

```mermaid
stateDiagram-v2
  [*] --> unavailable: member unavailable
  [*] --> failed: text does not convert / bad duration
  [*] --> ok: text+duration cached ok
  [*] --> failed: text+duration cached 400
  [*] --> running: no cached answer, request posted (shared with same text+duration)
  running --> ok: 2xx
  running --> failed: 400 (cached)
  running --> failed: other non-2xx or thrown (not cached)
  running --> running: member list change, a member still needs the request
  running --> [*]: member list change drops it (aborted, late reply ignored) / dispose
```

## Acceptance criteria

- [ ] A unit test on the controller with a fake `post`: a member with a convertible build starts a request and reports `running` with a null result, then `ok` with the reply's result once it resolves; an unavailable member reports `unavailable`, null result and makes no `post` call; a member whose text does not convert and a member whose duration is not a whole number in bounds each report `failed` and make no `post` call.
- [ ] A unit test: a 400 reply gives `failed`; a 500 reply and a thrown error each give `failed` and are not cached (setting a member list that still contains the member posts again); the 400 is cached (the same text and duration in a later member list makes no new `post` call). The test fails if a 400 is retried or a 500 is cached. (respec 1) The same holds for a 400 reply whose body is not valid rejection JSON (unparseable or an empty `issues`): `failed` and cached, with no new `post` call for the same text and duration; the test fails if the cache keys on the `rejected` outcome kind instead of the 400 status.
- [ ] A unit test on the cache: after a member's request is answered, removing it from the list and adding it back (and moving the same text and duration to another position) makes no new `post` call and reports `ok` with the cached result at once; two members with the same text and duration produce one `post` call and both report `ok`. The test fails if the cache key is the position or the member name instead of text plus duration.
- [ ] A unit test on aborts: when the list changes so no member needs an in-flight request's text and duration, that request's signal is aborted and its late reply (including one from a `post` that ignores the signal) changes no output; when the list changes but a member still needs it, its signal is not aborted, `post` is not called again, and its reply is applied. The test fails if every list change aborts everything, or if a late reply of an aborted request is applied.
- [ ] A unit test on dispose: with a request in flight, dispose aborts its signal, and a reply resolving afterwards does not call `onChange`; setting a list after dispose posts nothing.
- [ ] A unit test on positions: with position 1 unavailable and positions 2 and 3 present, the output has entries keyed 1, 2 and 3 with the statuses and results of their own members, and a changed member list that drops position 2 removes only its entry.
- [ ] A unit test that renders a component calling `useSetRuns` once with `renderToStaticMarkup` and a stubbed `fetch` shows the hook returns no entries for an empty list and makes no `fetch` call from the render of a non-empty list; the test fails if the controller is created or a request is posted during render.
- [ ] (respec 1) A unit test on `onChange`: setting a member list identical to the current one, or one that differs only in a member's name, calls `onChange` zero times; a list that changes a status or a result calls it. The test fails if `onChange` fires on every member-list set.
- [ ] (respec 1) `use-set-runs.ts` builds requests through the shared `auto-run.ts` helpers, so the repo's lint command (REPO.md `commands.lint`: `npx tsc --noEmit && npm run lint:dup`, typecheck plus the duplication check; the root `package.json` has no `lint` script) passes and `auto-run.test.ts` passes with its assertions unchanged.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-01

- Underspecified: whether a 400 with an invalid body is cached, `onChange` suppression had no criterion, and the lint criterion named a nonexistent `npm run lint`.
- Changed: the 400 rule keys on status code (stated, with a criterion), an `onChange` criterion added, the lint criterion names `commands.lint`.
- Existing branch work: none (no branch yet).
