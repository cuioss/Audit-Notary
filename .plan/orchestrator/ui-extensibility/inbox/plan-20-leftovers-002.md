envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:16:44Z

## Candidate lesson: Escape-closes-dialog claim ignored controls that consume Escape first

**Signal:** automated review (review-bot finding remediated in-run)
**Source record:** pr-comment finding `52c89b` (CodeRabbit inline, PR #165, `web-app/README.adoc:212`), resolution `fixed` by TASK-9 (fix commit `66573348`)

### What happened

The plan's new wording said the first Escape closes the dialog (and the tooltip with it). The operator had settled that wording during the outline ("follow the e2e test: first Escape closes the dialog and the tooltip with it", decision log 2026-12-14T21:24:59Z). The review bot pointed out that when a dialog's combobox list is open, the first Escape closes only the list and leaves the dialog open (`web-app/src/lib/components/Combobox.svelte:301-306`, covered by `Combobox.test.ts:261-273`). The same claim was in `web-app/src/lib/components/Tooltip.svelte:66-67`.

### Why it slipped

The wording was taken from one e2e test (`keyboard.spec.js`) that exercises a dialog without an open inner control. A passing test proves the case it runs, not the general sentence built from it. Nobody looked for components inside a dialog that handle Escape themselves.

### Candidate rule

When a sentence about keyboard behaviour is derived from a test, state it for the case the test covers, or check the nested controls that handle the same key (comboboxes, menus, date pickers) before generalizing. A pinned test is evidence for its own case only.

### Classification

Left to the orchestrator. It is related to the previous candidate from this plan (finding `2f2877`): both are documentation claims about dialog keyboard behaviour that were broader than what was checked, caught only by the review bot.
