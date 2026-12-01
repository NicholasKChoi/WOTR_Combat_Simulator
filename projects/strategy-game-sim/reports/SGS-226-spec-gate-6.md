# SGS-226 spec gate (6)

Read at origin/main plus the SGS-224 and SGS-225 tickets (neither is integrated). ticket-lint: no errors, one warning (line 108, the docs criterion). That is a doc-text criterion a reviewer may confirm, so it is acceptable.

Gap closed since gate 4: criterion 95 asked for an entry choice while a save was held. It is now two criteria, which are:
- A leave-the-page abort case for create and edit.
- A form-closes-on-entry-change case with no save in flight.

Scope's `busy` rule agrees with both. SGS-225 reached the same conclusion about aborts. The 401 stub at the route and the `my-sets-unavailable` place are now stated.

Checked and fine:
- Grounding. `validBuildName`, `name-form.tsx`, `entryLabel`, `blockStorageWrites`, `my-builds-unavailable` and the ARCHITECTURE.md "no other module defines a name form" sentence exist at origin/main as quoted. `createSetFixture` and `aoe4-build-sets.spec.ts` are new in SGS-225, which Scope says.
- Contracts. These match SGS-224:
  - `createBuildSet`, `updateBuildSet(id, request, secret, revision)` and the `{ok:false, status, message}` shape with `'network'`.
  - The 412 text `This set changed elsewhere`.
  - `MySetEntry`, `upsertMySet`, `readMySets`.
  The SGS-225 names `setEntry`, `entryKey.set`, the open flow and `SetMemberPicker` also match.
- Testable criteria.
  - Unit rules (request, Save-enabled, disabled options, member options, static render, preferred active member) have failing cases.
  - Message texts have a source in the design, the owner answer O3, or the code.
  - The existing-tests rule is a rule and not a list. The layout and Tab-order specs assert subsequences or the name form, as gate 4 found.
- Open questions: none. Decisions agree with the design and O3.
- Invariants A1-A3: the paths match or sit beside. None is changed.
- Size and risk. The estimate is 250 and standard. No `criticalPaths` symbol changes. Dependencies are stated.
- Diagrams are present and updated.
- Docs. `docs/aoe4-build-order-ui.md` and ARCHITECTURE.md are in Scope.
- Input validation: the form checks a name and 3 picks, so no schema library is needed.
- Unverified assumptions cover the route responses, the native select behavior, the storage throw, the storage event and the unmount abort.
- No rule exceptions are added. No overlap: SGS-227 depends on this ticket.

## Notes

- Criterion 98 refers to "the run-bar height rule the page already enforces". The implementer should reuse the measurement in `aoe4-split-scroll.spec.ts`.
- The estimate is exactly 250. If the page part grows past it, Risk becomes high.

## Verdict
verdict: READY
