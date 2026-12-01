# SGS-226 spec gate (4)

Read at origin/main plus SGS-224's and SGS-225's tickets (not integrated). ticket-lint: no errors, one warning (line 103, the docs criterion). It is a doc-text criterion a reviewer may confirm, so it is acceptable.

Checked and fine:
- Grounding. `validBuildName`, `name-form.tsx`, `entryLabel`, `myBuildsAvailable`, `blockStorageWrites`, `my-builds-unavailable` and the `auto-run-status` id exist as quoted. The `Discard your edits to "<label>"?` text matches `pages/apps/aoe4-build-order.tsx:127`. The ARCHITECTURE.md "no other module defines a name form" sentence exists.
- Contracts. `createBuildSet`, `updateBuildSet(id, request, secret, revision)`, `MySetEntry`, `upsertMySet`, `readMySets` and the failure shape `{ok:false, status, message}` match SGS-224 and the design. `setEntry`, `entryKey.set`, `SetMemberPicker` and the open function match SGS-225. The 412 text is `This set changed elsewhere`.
- Design agreement. The design's New set, Edit set and keyboard rows and owner answer O3 agree with the body. No open questions.
- Tab-order and layout specs (`aoe4-split-tab-order.spec.ts`, `aoe4-my-builds.spec.ts`) assert subsequences or the name form only, so the two new buttons do not break them.
- Risk standard. The estimate is 250, not over 250. No `criticalPaths` symbol is touched. Scope adds no new rule exceptions or hand-rolled validators.

## Notes

- Criterion 92 (and the 401 case in respec 1) needs the page to send a bad bearer. `readMySets` drops entries whose secret fails `EDIT_SECRET_PATTERN`, so a 401 cannot be seeded through storage and must be stubbed at the route. The implementer can do this, but the ticket could say so.
- `my-sets-unavailable` has no stated place. Following `my-builds-unavailable` in `save-build.tsx` is the obvious choice.
- The LOC estimate sits exactly on the 250-line trigger. If the page part grows past it, Risk becomes high.

## Spec gaps

- Acceptance criteria 95 (respec 1) - it requires "choosing another entry" while a create or edit request is held, but Scope makes a set save in flight busy for the select and the picker, so the select is disabled and neither a user nor Playwright `selectOption` can choose. The criterion cannot be met as written, and the "form closes when the active entry or the open set changes" half names no reachable trigger. SGS-225's own spec reached the same conclusion: the reachable abort is leaving the page. An implementer would either enable the select during a save, against Scope, or write a spec that cannot run. Fix: restate the criterion on the reachable cases. First, with a held create or edit request, leaving the page aborts it and the late answer writes no My sets storage, entry or open state and logs no console or page error. Second, name the reachable event that closes an open set form (for example a successful open, or the active entry changing through the open flow) with one spec case, or state in Scope that the close and abort are defensive and covered by a unit test on the page's controller logic. Keep the Scope sentence "counts as busy for the select and picker" consistent with whichever is chosen.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
