envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:46Z

component=audit-notary-design
category=anti-pattern
source=pr-comment 46d19d (PR #112, sourcery-ai, web-app/src/lib/components/Button.svelte:223, also Link/Notice/Chip; resolution fixed by TASK-17)

# Kit prop and style changes reached the PR without the audit-notary-design screenshot critique

The plan changed the rendered sizing and wrapping of Button, Link, Notice and Chip and the views using them, but the screenshot critique required by CLAUDE.md ("every change to the look or the interaction of the web app goes through /audit-notary-design: its rules, its checklist and its screenshot critique") was not run before the PR. The review bot caught it; TASK-17 ran the critique in English and German at desktop and phone width after the PR was open.

## Rule

A plan whose footprint touches web-app/src components or views must schedule the audit-notary-design screenshot critique as a task before the PR is created (not as a review fix), covering both languages and both widths.
