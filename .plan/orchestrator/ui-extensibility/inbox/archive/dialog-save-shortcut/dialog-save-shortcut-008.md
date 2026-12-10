envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:48:42Z

# Candidate lesson: invalidating a pending request in the dialog `close` event is too late

Source: review-bot finding 07a5ab (PR #131, coderabbitai review body, about
`web-app/src/lib/views/categories/NewCategoryDialog.svelte:101`, resolution fixed by TASK-19 in bdd97ea).

## Observation

After the first fix (finding 2a14c9) the attempt number moved on only in `reset()`, which runs from the outer dialog's
`close` event. The HTML dialog close steps queue the `close` event as a task, so a create response arriving between
"Discard changes" and that event still matched the attempt number and navigated after the person had chosen to
discard. `Dialog` handled the discard in local state only and did not tell its host.

## Fix applied in run

`Dialog` gained an optional `ondiscard` callback that runs synchronously when the person chooses Discard changes;
NewCategoryDialog moves its attempt number on there. A create that was not discarded still navigates. New tests in
`components.test.ts` and `definitions.test.ts`; one sentence in the specification.

## Possible rule

A shared modal component that owns a discard decision must notify its host synchronously at the moment of the
decision, not rely on the asynchronous `close` event; hosts with pending async work invalidate it in that callback.
This fix needed a second review round; the first fix only moved the race window.
