envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:29:17Z

# Candidate lesson: Keep a task in_progress when its closing step runs before verification

- Source: plan-retrospective (asciidoc-preview-tables), aspects chat_history_analysis, logging_gap_analysis
- Component: `plan-marshall:execute-task`
- Category: bug
- Confidence: high

## Context

In phase 5 the leaves for TASK-2 and TASK-3 both reported that finalizing the task's last step marked the whole task
`done` although none of its verification commands had produced a result (the build server had returned `running`).
Each leaf had to set the task back to `in_progress` by hand before handing the verification back.

## Root cause

The closing `finalize-step` transitions the task to `done` on step completion alone; it does not consult whether the
task's verification is still owed or running.

## Proposed action

Make the closing step leave the task `in_progress` (or require `--verification-owed`) whenever the task's verification
has not produced a green result in this envelope, so no leaf has to undo a premature `done`.

## Evidence

- chat_history_analysis: TASK-2 leaf "The closing step marked the task done before any check had run. I set it back to in_progress"
- chat_history_analysis: TASK-3 leaf "The only step's finalize-step closed the task as done before verification ran"
- logging_gap_analysis: 7 of 8 execute dispatches ended in `verification_handback`
