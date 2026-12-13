envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:19:55Z

## Context

Source: Q-Gate finding 7ce66e, phase 5-execute, test-failure (severity error, resolution fixed by TASK-14).

The orchestrator-tier end-to-end run (verify -Pe2e -pl web-e2e -am, shard 3, desktop) failed tests/keyboard.spec.js:17 "the keyboard alone opens the help and the search, goes to a lens, creates a document and saves it": expect(locator('dialog[open]')).toHaveCount(0) received 1. The spec had been written in TASK-12 without a run, because end-to-end runs are orchestrator-tier and cannot run inside a task.

Related follow-up commit on the branch: "test(web-e2e): give the first Escape in the shortcut help to the tooltip of its close act" - the first Escape closed the tooltip of the focused close act, not the dialog.

## Candidate lesson

- An end-to-end spec authored without a run costs a full orchestrator-tier e2e cycle plus a fix task; worth planning a dedicated run right after an e2e-authoring task instead of discovering it in the end-of-phase sweep.
- Domain fact for keyboard tests in this web app: when focus sits on an act with a tooltip, the first Escape dismisses the tooltip (WCAG 1.4.13 dismissable content) and only the second closes the dialog. Keyboard-path specs must account for it.
