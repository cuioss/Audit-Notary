envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:52:30Z

## Candidate lesson: Index .svelte and .properties files in the architecture content search

Source: plan-retrospective (aspects chat-history-analysis, permission-prompt-analysis, request-result-alignment).
Component: plan-marshall:manage-architecture. Category: improvement. Confidence: high.

## Context

Four separate dispatches of this plan reported the same coverage gap: the 3-outline quality check, the 4-plan
quality check (scope-criterion sweep for `shell.user.signed-in-as` returned 0 although `TopBar.svelte` and
`messages_en.properties` contain it), the 4-plan task planner (catalogue lines located by reading files), and the
execute envelope (could not list every `Avatar` consumer). Two leaves then fell back to forbidden Bash `tail` /
`git grep`, because `Grep` was not granted to the dispatched leaf either.

## Root cause

`architecture find` / `architecture search --content` do not inventory `*.svelte` or `*.properties` files, so a
Svelte web-app with property-file message catalogues has no sanctioned content search at all inside a leaf.

## Proposed action

Include `.svelte` and `.properties` (and other text sources a module's build consumes) in the inventory the
content search walks, or report their exclusion in the search's coverage fields so a zero is never read as a clean
sweep. Until then, the leaf contract should name these trees as a coverage gap to return, not to work around.

## Evidence

- chat-history-analysis: four hand-back reports name the same gap; two name Bash `tail` / `git grep` workarounds
- request-result-alignment: the D1 criterion "`shell.user.signed-in-as` exists in neither catalogue" could not be swept
