envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:12Z

## Context

Source: review-bot finding d14b88 (CodeRabbit, PR 150, inline at web-app/src/lib/shell/CommandPalette.svelte:274, Minor, Functional Correctness), resolution fixed by TASK-16 (fix commit 819255a / 09e47c4 "fix(web-app): claim a shortcut only where it acts").

The help command inside the command palette carried aria-keyshortcuts for the global help key ("?"), but the global help binding does not act while focus is inside the open palette dialog (find() in web-app/src/lib/components/shortcuts.ts rejects it there). The attribute advertised a shortcut that did nothing.

## Candidate lesson

A slipped-then-caught defect: aria-keyshortcuts (and any visible shortcut hint) must be claimed only where the binding actually acts in the current focus context. A global binding that a dialog suppresses must not be advertised on elements inside that dialog. A unit check that every element with aria-keyshortcuts resolves to an active binding in its own scope would have caught it before review.
