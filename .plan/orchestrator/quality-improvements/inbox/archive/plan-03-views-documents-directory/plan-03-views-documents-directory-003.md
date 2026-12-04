envelope_version=1
sender_type=plan
sender_id=plan-03-views-documents-directory
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T13:53:29Z

component=plan-marshall:manage-architecture
category=improvement
title=Index .svelte and .properties files so leaves can run content sweeps
confidence=high

# Index .svelte and .properties files so leaves can run content sweeps

## Context

In plan-03-views-documents-directory the architecture inventory held no .svelte or .properties file. The refine leaf, both Q-Gate leaves and the planning leaf ran without Grep/Glob and could not check the scope criteria of deliverables 2 and 4 (no role=status/aria-live line, no :global(.btn|.chip|.link) and no class: left in the views). Each returned the sweep as a coverage gap and the Q-Gate hash writes were recorded --partial.

## Root cause

architecture search --content walks only the inventoried source categories, which for the web-app npm module list .ts and .js files; Svelte components and message catalogues are invisible to the one content-search path a leaf is allowed to use.

## Proposed action

Include .svelte (and .properties resources) in the npm/maven module file inventory, so architecture search --content and find cover them; until then, the Q-Gate scope-criterion validator should mark such criteria as not_run with an explicit orchestrator follow-up step.

## Evidence

- aspect: llm_to_script_opportunities - content sweep returned as coverage gap by 3 leaves
- aspect: chat_history_analysis - Q-Gate 4-plan report: "find web-app/src/lib/views/**/*.svelte returns 0"
- aspect: decision.log 2026-12-03T20:22:40Z - "scope-criterion content sweep not run (svelte not inventoried)"
