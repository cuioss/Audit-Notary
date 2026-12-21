envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:20Z

## Candidate lesson: a retry that fails with the same message is not announced

Source signal: review-bot finding on PR #195 (plan tags-on-persons), resolved fixed by TASK-24 (873c9ea0).

Record:
- 8955a5 (CodeRabbit, ProfileView.svelte:173): when the tag-read retry fails with the same error, `tagFailure` does not change, so the Notice live region makes no new announcement and focus returns to the same retry control with no feedback. `read(true)` already had an unchanged-failure announcement (lines 143-145); the new tag retry did not reuse it.

What happened: a new retry path was added beside an existing one without its accessibility behaviour; a screen-reader user gets silence on a repeated failure.

Possible corrective direction: every retry control announces its outcome after it settles, including an unchanged failure; reuse the existing helper rather than relying on a state change of the Notice text.
