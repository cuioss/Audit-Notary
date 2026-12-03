envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T16:59:00Z

Source: Q-Gate finding d41941 (phase 3-outline, resolved fixed)

Observation: the deep-lane outline gave deliverable 1, a measurement-only deliverable (change_type analysis, no repository file changed), the `module_testing` profile over web-app/src/lib/views/configuration/configuration.test.ts and web-app/src/lib/views/threats/sheet.test.ts. Both files were already in deliverable 2's `module_testing` scope. A `module_testing` profile on a read-only deliverable makes phase-4-plan create a test-writing task for files that deliverable must not change.

Resolution in run: deliverable 1's profile changed from `module_testing` to `verification`; criteria text unchanged, so no criteria re-freeze was needed.

Candidate rule: when an outline deliverable only measures or surveys (no file expected to mutate), give it a non-mutating profile (`verification`) and keep the test files in the scope of the deliverable that changes them. Component: plan-marshall:phase-3-outline (profile assignment per deliverable).
