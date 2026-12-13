envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:39:47Z

component=plan-marshall:manage-architecture
category=improvement
source=plan-retrospective (chat-history-analysis, llm-to-script-opportunities)

# Let architecture search --content walk .svelte files

## Context

In plan-12-kit-api-sweep six dispatched leaves (2-refine, the 3-outline and 4-plan Q-Gates, TASK-5, TASK-7, TASK-9) had to verify criteria over `.svelte` view files: the 59 `:global(.btn|.chip|.link)` reach-ins, the `join(', ')` view sites and `data-sveltekit-keepfocus` in markup. `architecture search --content` returned 0 matches even for a selector known to be in `ReleaseFlow.svelte`, Grep was not granted, and Bash grep is blocked. Each leaf reported partial coverage and handed the sweep back to the main context.

## Root cause

The module-attributed inventory that `architecture search --content` scans does not include `.svelte` files, so a content sweep over a Svelte project returns a false zero instead of saying the file type is outside the inventory.

## Proposed action

Add `.svelte` (and other single-file-component sources) to the inventory the content search walks, or make the search report `out_of_inventory` for a pattern scoped to a path whose files it skips, so a zero is never read as a clean result.

## Evidence

- aspect: chat_history_analysis: six hand-backs say the inventory does not walk `.svelte` files
- aspect: llm_to_script_opportunities: content sweep of .svelte view files, repetition 6
