envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:48:10Z

# Candidate lesson: a discarded create dialog still acted on the answer of its pending request

Source: review-bot finding 2a14c9 (PR #131, sourcery-ai, inline at
`web-app/src/lib/views/categories/NewCategoryDialog.svelte:160`, resolution fixed in 7b9f7a8).

## Observation

With a category create request pending, confirming "Discard changes" closed and reset the dialog while `create()`
kept running; its continuation then navigated away and could touch a draft the person had started since.

## Fix applied in run

NewCategoryDialog numbers its create requests: closing the dialog (a confirmed discard included) moves the number on
and clears busy, so the answer of an earlier request neither navigates, nor sets a refusal, nor touches a newer draft.
The request already sent cannot be recalled. Covered by a new definitions test.

## Possible rule

A dialog whose save act is asynchronous must invalidate the pending attempt when it closes without saving, and ignore
the late answer. The first fix was incomplete (see candidate for finding 07a5ab): invalidating on `reset()` in the
`close` event is too late, because the HTML dialog close steps queue that event as a task.
