envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T13:55:13Z

id=pending
component=web-e2e
category=bug
created=2026-12-03
bundle=audit-notary

# A sign-in helper that waits for the first view with the 5 s default fails under four shards

The full sharded run on the final tree passed 1018 of 1020 specs. The two failures (a categories spec and a threat-model-wizard spec) failed in the sign-in helper: `await expect(page.getByTestId(view)).toBeVisible()` after `page.goto(login?return=...)` timed out at the 5 s default with "element(s) not found". Alone, in repeats, the specs passed: the cause is the load of four parallel shards, not the code.

## Fix

The helper that signs in and the shell helper (`expectShell`) must wait for the first view as long as a full page load takes. The eleven sign-in helpers now pass `{ timeout: FULL_LOAD_TIMEOUT }` for that first check only; the review of the change added the second rule: a helper with two such waits can exceed the 30 s test timeout (Sourcery caught `loginToRelease`, which waited 15 s for the view and 15 s for the record), so only the first wait of a helper takes the long bound.

## Proposal

A lint or a spec-helper review rule: the first assertion after a navigation in a helper uses the shared load timeout, later assertions of the same helper use the default; a helper's worst-case sum stays under the test timeout.
