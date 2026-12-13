envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:15Z

## Context

Source: review-bot finding 4ffcb0 (CodeRabbit, PR 150, review body), resolution fixed by TASK-17.

Two points in the review:

1. Help listed Save in dialogs that have no save act. Dialog.svelte mounted its dialog-save handler whenever its element existed, open or not; activeBindings() counted any mounted handler as active; the help's own dialog is always mounted, so a dead Save row showed on every page. Fix: list Save only when the dialog has a current save act, while every open dialog still cancels the browser save default.
2. Nitpick on web-e2e/tests/keyboard.spec.js:65: locator.press('Enter') focuses the target first, so a "keyboard only" test bypassed Tab navigation. Fix: reach Save with page.keyboard.press('Tab'), assert toBeFocused(), then press Enter through page.keyboard.

## Candidate lesson

- "Mounted" is not "active": a shortcut registry that lists a binding must ask whether its act currently exists, not whether its handler is registered. Suppressing a browser default and offering an act are two separate concerns.
- Keyboard-only end-to-end tests must drive focus with page.keyboard (Tab) and assert focus; locator.press() focuses the element itself and hides focus-order regressions.
