envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:48:08Z

## Candidate lesson: test fixture hand-listed the reads of a page

Source: review-bot finding e533c4 (PR #137, coderabbitai, profile.test.ts:219), resolved fixed by TASK-8
(commit d4abc4d).
Component: web-app/src/lib/views/directory/profile.test.ts.

The test helper listed the three reads of the profile page by hand, mirroring the read dependencies of
ProfileView.svelte:84 and directory.ts:259-265. CodeRabbit flagged it under the path instruction "a
hardcoded list that must mirror a set defined elsewhere is a defect unless derived from that source".
Fix: the helper takes the reads from the workshop scenario itself and keeps the no-rights session.

Observation: web-app tests that stub responses should delegate to the scenario mock rather than restate a
view's request list, or the CodeRabbit path instruction will flag them in every plan of the epic.
