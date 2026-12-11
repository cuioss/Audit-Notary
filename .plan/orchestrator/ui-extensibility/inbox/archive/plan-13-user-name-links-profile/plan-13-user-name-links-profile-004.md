envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:47:54Z

## Candidate lesson: focus fallback lost after a retry that returns no entry

Source: review-bot finding 335884 (PR #137, sourcery-ai, ProfileView.svelte:99), resolved fixed by TASK-8
(commit d4abc4d).
Component: web-app/src/lib/views/directory/ProfileView.svelte.

When a failed profile read is retried and the server returns no entry, the profile-name field is absent
and clearing `readFailure` removes the retry button, so `focusAfter` found neither target and left focus on
the document. Fix: the invitation's act (the link to /welcome) became the third focus target.

Observation: a focus-after-retry chain must cover every state the retry can land in, including the empty
one. Possible corrective: when a view moves focus after an async action, list its outcome states and give
each one a focus target, and test the empty outcome.
