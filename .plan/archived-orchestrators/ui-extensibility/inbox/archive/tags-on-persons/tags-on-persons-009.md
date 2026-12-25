envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:14Z

## Candidate lesson: new tests asserted against an assumed DOM or fixture, not the real one

Source signal: Q-Gate findings, phase 5-execute (plan tags-on-persons), test-failure, all fixed.

Records:
- 546dfb (TASK-19): pickers.test.ts:653 used `input.closest('.field')`, but the standalone PickerHarness renders the combobox inside FieldFrame (`div.frame`), so the lookup returned null. Test written by TASK-8.
- 51205b (TASK-19): pickers.test.ts:755 expected `listPersons` to be called with `{ query, team }`; the picker now always passes `tagAll: []`. TASK-8 updated two of three such expectations and missed the third.
- 0d8781 (TASK-22): directory.spec.js:1204 expected "One person was added." but the catalog-admin scenario answers POST /api/v1/directory/persons with a canned body listing two persons whatever is sent. The existing test at directory.spec.js:584 already expects the canned text.

What happened: the test-writing tasks wrote assertions from the intended behaviour, not from the harness / fixture actually in use, and the error only showed in the orchestrator-tier module-tests or e2e run.

Possible corrective directions: before asserting a count or a container, read the scenario's canned response and the harness markup; when changing a call signature, sweep every expectation of it in the test file (not only the ones next to the change).
