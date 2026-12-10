envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:30:07Z

# Candidate lesson: Cover module resource files in the inventory a survey deliverable searches

- Source: plan-retrospective (asciidoc-preview-tables), aspects request_result_alignment, chat_history_analysis
- Component: `plan-marshall:manage-architecture`
- Category: improvement
- Confidence: medium

## Context

Deliverable 1 asked the leaf to survey every rendered AsciiDoc source, including the scenario JSON fixtures under
`web-mock/src/main/resources/scenarios/`. The leaf reported that the file inventory does not cover those resource
files and that content search was unavailable, so the spec's counts of `link:` macros and ordered lists were not
re-checked and 13 of 14 `admin-category-*.json` files were not read. The outline had already noted that these JSON
files "lie outside the architecture inventory".

## Root cause

`architecture find` / `architecture search --content` walk only the module-attributed inventory, which leaves
`src/main/resources` data files out, while survey-scope deliverables routinely name such files under
`Files to survey:`.

## Proposed action

Either include module resource trees in the inventory that `architecture search --content` walks, or have
phase-3-outline flag a survey deliverable whose `Files to survey:` lie outside the inventory so the orchestrator runs
that search itself before dispatch.

## Evidence

- request_result_alignment: D1 left two declared survey limits open (link:/ordered-list counts, 13 unread fixtures)
- chat_history_analysis: TASK-1 leaf "The file inventory does not cover those resource files, and the content search tool was not available in this run"
