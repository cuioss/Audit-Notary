envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:08:48Z

## Candidate lesson: documentation deliverable verified by a command that reads none of its files

- Source: Q-Gate finding f14ad4 (phase 3-outline, warning, resolved `fixed` via TASK-8 edit)
- File: doc/specification/web-app.adoc (also .claude/skills/audit-notary-design/SKILL.md, doc/concepts/visual-design.adoc, web-app/README.adoc)
- Signal: signal_qgate_pending_count

### Observation

Deliverable 5 changed a skill file and three AsciiDoc pages, but its Verification command was the web-app `npm run lint`
(eslint, stylelint over src, text-literal lint), which reads none of those files. Its criteria named the
`pm-documents:ref-asciidoc` validation (format, links, cross references) that no command ran.

### Correction applied in-run

TASK-8 now requires the `pm-documents:ref-asciidoc` format and link validation over the three AsciiDoc pages, with the result
recorded in the task log.

### Possible rule

A documentation-only deliverable is verified by the AsciiDoc format and link validation, not by a code module's lint; the
outline should not reuse the code module's canonical command for doc deliverables.
