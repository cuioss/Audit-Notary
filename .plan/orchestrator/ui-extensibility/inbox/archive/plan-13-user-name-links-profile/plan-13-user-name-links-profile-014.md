envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:53:13Z

## Candidate lesson: Give the /audit-notary-design screenshot critique an owning step before the PR

Source: plan-retrospective (aspects request-result-alignment, chat-history-analysis).
Component: audit-notary-design (project skill). Category: improvement. Confidence: high.

## Context

The outline's Approach and the project's CLAUDE.md require every change to the look of the web app to pass the
`/audit-notary-design` screenshot critique (here: top bar at 1440/1024/390 px, light and dark, en and de, profile
open). Three dispatches of this plan (execute envelope 1, the TASK-7 axe fix, create-pr) each reported the critique
as owed; none ran it, and the PR merged naming it under "Not covered by this PR".

## Root cause

No task and no finalize step owns the critique: it needs the mock, the dev server and Playwright running, which no
leaf in the plan started, so each step passed the obligation on to the next until the merge.

## Proposed action

For any plan whose footprint touches `web-app/src/**/*.svelte` or the design tokens, have phase-4 emit an explicit
task (or a project-defined finalize step before create-pr) that runs the screenshot critique against the scenario
mock and records its captures; the PR body then cites the captures instead of naming the gap.

## Evidence

- request-result-alignment: gap "the screenshot critique was never captured; the PR names it as not covered"
- chat-history-analysis: three hand-back reports list the critique as still owed
