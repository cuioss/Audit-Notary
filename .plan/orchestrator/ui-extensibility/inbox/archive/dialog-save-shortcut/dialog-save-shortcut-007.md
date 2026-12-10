envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:48:34Z

# Candidate lesson: a dialog-level Escape handler took Escape away from a native select

Source: review-bot finding 243059 (PR #131, sourcery-ai, inline at `web-app/src/lib/components/Dialog.svelte:190`,
resolution fixed in 7b9f7a8 after an owner decision).

## Observation

`Dialog.handleKeydown` cancelled Escape whenever the dialog had changes, before the browser could hand it to the
focused control. Escape on an open native select picker opened the discard question instead of closing the picker.

## Fix applied in run (owner decision)

An Escape whose target is a select is no longer caught on its keydown; a close request that reaches the dialog still
asks through the `cancel` event. Unit test added; the specification says so.

## Accepted residual risk

CodeRabbit finding 45eaa7 (Major) then showed a three-Escape sequence where the editor's close watcher is no longer
cancelable (no user activation between presses), so the editor closes without asking. The owner accepted that risk;
no code change.

## Possible rule

Do not intercept keys on keydown at dialog level that native controls inside the dialog also use; route the close
through the platform `cancel` event and know its close-watcher limit (a close request without intervening user
activation may not be cancelable). Decide this trade-off with the owner up front for every modal with a discard
question.
