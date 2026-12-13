envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:19:46Z

## Context

Source: Q-Gate finding c2fad0, phase 3-outline, scope_criterion_validator, under_coverage for deliverable 3 (severity warning, resolution taken_into_account).

The success criterion "the save-key predicate exists only in shortcuts.ts / every key test passes unchanged" was checked with a content search over the architecture inventory (Meta+S|metaKey|ctrlKey|aria-keyshortcuts, 520 files). It found save-key tests outside the declared affected files: web-app/src/lib/forms/table.test.ts, web-app/src/lib/views/categories/definitions.test.ts, web-app/src/lib/views/threats/editors.test.ts, web-app/src/lib/views/configuration/configuration.test.ts and web-e2e/tests/configuration.spec.js.

Second half of the finding: .svelte files are NOT in the architecture inventory, so a content sweep over components (who else tests event.key for a shortcut) could not be run at outline time.

## Resolution in run

TASK-5 named the outside tests in its description (not as steps, because the declared-set closure check admits only declared paths); TASK-4 carried a manual .svelte sweep.

## Candidate lesson

- When a deliverable changes a cross-cutting string (here the aria-keyshortcuts value of the dialog save key), the outline should sweep for every test that asserts that string and list them, not only the tests next to the changed module.
- The architecture inventory of this project does not walk .svelte files; a content sweep over web-app/src for component behaviour silently under-covers. Worth either an inventory fix or an outline rule for Svelte projects.
- The closure check forced out-of-scope files into task descriptions instead of steps; a pattern worth judging across plans.
