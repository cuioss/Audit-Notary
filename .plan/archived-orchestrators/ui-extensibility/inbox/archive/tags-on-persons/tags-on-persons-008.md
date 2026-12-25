envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:13Z

## Candidate lesson: swapping a shared form control (native select to Combobox) broke unit tests the outline sweep did not cover

Source signal: Q-Gate findings, phases 3-outline and 5-execute (plan tags-on-persons).

Records:
- 43e2d6 (3-outline, taken_into_account): the outline swept `selectOption` in web-e2e/tests (23 files) for deliverable 6, which moves CatalogPicker from the native Select to the Combobox.
- 14302f, ae0b30, 42f5c9, 5e793b, 7261b9 (5-execute, test-failure, fixed by TASK-20): web-app unit tests SchemaForm.test.ts, catalogs/entry.test.ts, incidents/sheet.test.ts (helper pickRecipient, two failures), isms/risk-sheet.test.ts still drove the field as a native select (`option[value=...]`, `fireEvent.change`) or matched one label text that the Combobox now renders three times (input, chip, sr-only held text). All "stale test selector; production code as designed".
- bdc531 (5-execute, e2e, fixed by TASK-21): catalogs.spec.js asserted `option:checked` on /owner/team and /owner/role, missed although the file was in scope.
- Later scope-creep findings (f2205c, 3cb7d4) list the four unit-test files as outside the declared scope, i.e. they were never in the plan.

What happened: the consumer sweep for the DOM contract change searched for the e2e idiom (`selectOption`) only. The unit-test idioms for the same contract (native option queries, `fireEvent.change`, single-match `getByText` / `findByLabelText`) were not searched, so the gap surfaced as five module-test failures and one fix task.

Possible corrective direction: when a deliverable changes the rendered DOM of a shared component, sweep every test idiom that drives the old DOM in both unit and e2e tests and declare the hits.
