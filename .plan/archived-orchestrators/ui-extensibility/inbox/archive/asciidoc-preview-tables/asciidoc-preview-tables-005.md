envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:33Z

# Candidate lesson: Java and TypeScript twin renderers diverged on String.split trailing-empty semantics

- Source: review-bot finding bddae9 (coderabbitai), PR #134, resolved `fixed` in-run (TASK-16, parity cases TASK-15)
- Signal: automated review (remediated in-run)
- Location: `web-app/src/lib/test/scenarioFetch.ts:198` (twin of `web-mock/.../AsciiDocPreview.java`)

## What happened

Java's `String.split` drops trailing empty strings; JavaScript's `split` keeps them. For `[cols="1,1,"]` the mock
counted two columns and the web app test twin three, so the same source rendered `[a,b] / [c,d]` in one and
`[a,b,c] / [d]` in the other. No parity test covered the edge.

## Candidate rule

When a parser exists as a Java implementation plus a TypeScript twin, the twin does not translate library calls one to
one: normalise the known semantic differences explicitly (split trailing empties, regex flags, integer range), and
keep a shared table of parity cases both test suites run, including the edge inputs.
