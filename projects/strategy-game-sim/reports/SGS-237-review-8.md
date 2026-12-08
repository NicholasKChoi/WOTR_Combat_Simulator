# SGS-237 review 8

Delta re-review after Rework 1 of `sgs-237-set-member-dropdown`. Ticket type Chore, risk standard. Base `origin/main` (merge base 55ad6c8). Tip `a34318b78ca56484b0a25d61efbd86fedc6af31d`, the tip review-6 bounced. Review-6's only blocking finding was missing claim rows in the mutation record, and the rework was record-only (`SGS-237-implementer-7.md`).

## Delta

- The task checkout's `HEAD` and `sgs-237-set-member-dropdown` are both `a34318b78ca56484b0a25d61efbd86fedc6af31d`, and the working tree is clean. `git diff <approved-tip>..HEAD` is empty. The code, docs, CSS and tests are byte-identical to what review-6 reviewed in full, so every review-6 pass still holds: criteria 1-10, invariants, lint, unit tests, `next build`, and the UI inspection. None of it was re-run.
- No test file changed, so no test outside the delta could have been weakened.
- No scratch checkout was made, since there is no code delta to diff, lint or inspect. No UI inspection was run because the delta changes no UI.

## Mutation record

`mutation-items.sh <task checkout> origin/main` prints `at a34318b78ca56484b0a25d61efbd86fedc6af31d 3ae002dcc041d179`. That is the hash quoted in implementer-7 and implementer-5, so the record is not stale. There is no acceptance-test report for this ticket.

Implementer-7 adds a claim row for each of the four gaps review-6 listed. Each row uses the dictated break verbatim and names the dictated failing line. I checked each one against the code at the tip:

| Item | Claim | Break | Failing line | Check |
|---|---|---|---|---|
| set-member-picker.test.ts:49 | "one option per member" | `set-member-picker.tsx:33` `members.slice(0, 2)` | test.ts:53 | :53 `toEqual`s the full three-option array, so it fails on two options. Holds. |
| set-member-picker.test.ts:49 | "in position order" | `set-member-picker.tsx:33` `[...members].reverse()` | test.ts:53 | The same `toEqual` is order-sensitive. Holds. |
| aoe4-build-sets.spec.ts:342 | "keeps the run bar within its share" | `.memberSelect` `height: 20rem` (workbench.module.css:139) | spec.ts:351 | `readPicker` (spec.ts:323) computes `barShare` as `scrollHeight / innerHeight <= 0.4`. A 320 px select in an 800 px viewport makes it false. The title and options are unaffected. Holds. |
| aoe4-build-sets.spec.ts:329 | "every option the full label" | `set-member-picker.tsx:35` `memberLabel(position, name?.slice(0, 50) ?? null)` | spec.ts:337 | Only the option text changes. The title at :30 is computed separately, so the options field alone differs. Holds. |

The other claims in these test names already had rows in implementer-5: "the active one selected", "an unavailable one disabled", "the select title holds the active label", and "labels each option". Review-6 accepted them. Every item the script prints now has a row whose failing line is its own.

## Acceptance criteria

1-10: pass. The code has not changed since review-6, and the evidence is as given there.

## Invariants touched

A1, A2 and A3 hold, and S1-S3 do not apply (unchanged from review-6).

## Bot reconciliation

There is no `reviewBot` block, so this section was skipped.

## Non-blocking notes

Carried from review-6:
- `acceptance/aoe4-build-sets-compare.spec.ts:384-390` has a pre-existing un-polled `evaluateAll` flake. It belongs in the backlog.
- Import-list ordering is cosmetic.

## Coverage

- Read implementer-7 and review-6.
- Confirmed the tip and a clean tree in the task checkout.
- Ran `mutation-items.sh` over the full range.
- Read `set-member-picker.tsx`, `.memberSelect` in `workbench.module.css`, and `readPicker` in `aoe4-build-sets.spec.ts` to check each break against its failing assertion.
- Ran no mutations, acceptance tests or lint, since no code changed.

## Verdict
verdict: APPROVE
tip: a34318b78ca56484b0a25d61efbd86fedc6af31d
