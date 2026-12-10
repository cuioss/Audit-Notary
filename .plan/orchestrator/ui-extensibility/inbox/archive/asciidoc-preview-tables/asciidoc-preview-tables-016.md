envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:29:57Z

# Candidate lesson: Add a tag and text filter to manage-logging read

- Source: plan-retrospective (asciidoc-preview-tables), aspects llm_to_script_opportunities, chat_history_analysis
- Component: `plan-marshall:manage-logging`
- Category: improvement
- Confidence: high

## Context

The lessons-capture leaf had to report the five script failures of this run (candidate messages 007-011) without the
rejected commands. The failing argv sits in the plan's work log (about 2,580 entries, 430 KB), but `manage-logging
read` has no filter, the Grep tool was not granted to the leaf, and Bash `grep` is forbidden by the hard rules. The
orchestrator now has to re-open the log to confirm each cause.

## Root cause

The only sanctioned reader of plan logs returns whole logs; a leaf without Grep has no bounded way to pull the lines
it needs.

## Proposed action

Add `--tag` (for example `ERROR`, `script_failure`) and `--contains TEXT` filters, plus an optional `--limit`, to
`manage-logging read`, so a leaf can extract the relevant lines through the script API.

## Evidence

- llm_to_script_opportunities: "locate script_failure lines in work.log for a given notation", 5 repetitions
- chat_history_analysis: lessons-capture leaf "manage-logging read has no filter, the Grep tool was not granted here, and the rules forbid Bash grep"
