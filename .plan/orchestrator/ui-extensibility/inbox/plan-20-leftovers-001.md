envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:16:40Z

## Candidate lesson: doc claim about tooltip-on-first-action overgeneralized across dialogs

**Signal:** automated review (review-bot finding remediated in-run)
**Source record:** pr-comment finding `2f2877` (CodeRabbit inline, PR #165, `web-app/README.adoc:210`), resolution `fixed` by TASK-9 (fix commit `66573348`)

### What happened

The plan rewrote the Tooltip row in `web-app/README.adoc` (and the matching comment in `web-app/src/lib/components/Tooltip.svelte:65-67`) to say that a dialog focuses its first action and that action shows its tooltip. The review bot pointed out that Ctrl+K opens the command palette, whose `initialFocus` is a search input with no tooltip (`web-app/src/lib/shell/CommandPalette.svelte:196-203, 216-231`). The claim was true for some dialogs and stated as true for all of them.

### Why it slipped

The phase-3 outline and the phase-4 Q-Gate checked the cited lines of the README row, the Tooltip comment and the e2e test, but not the population of dialogs the sentence quantified over. The Q-Gate log notes that `.svelte` files are outside the architecture inventory, so a content sweep for other dialogs' `initialFocus` targets could not run.

### Candidate rule

When a documentation or comment change states a behaviour for "every dialog" (or any other class of component), enumerate the members of the class and check each one, or narrow the sentence to the members it was checked against. A claim's quantifier is part of what has to be verified.

### Classification

Left to the orchestrator: this may be a project-local writing rule (Audit Notary doc claims), or it may belong with the coverage gap below (`.svelte` files not inventoried, so a sweep over components is not available to leaves).
