envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:48:01Z

## Candidate lesson: deferred focus getters queried the whole document

Source: review-bot findings ee4719 (sourcery-ai, ProfileView.svelte:98) and a496e4 (coderabbitai,
ProfileView.svelte:99) - the same defect, reported by both bots; both resolved fixed by TASK-8 (commit
d4abc4d). One message for both records because they name one defect.
Component: web-app/src/lib/views/directory/ProfileView.svelte.

The retry's deferred focus getters queried the document for the profile field or the retry button. If the
user left the profile and opened it again before an old retry settled, the old continuation focused the
new page's controls. The `onDestroy` cleanup did not stop that continuation. Fix: the page instance records
its destruction and the deferred getters check it, so a retry from a destroyed instance moves no focus.

Observation: an async continuation in a Svelte component that touches the DOM must be scoped to its own
instance (element refs, or a destroyed flag checked in the continuation), not to `document` queries.
