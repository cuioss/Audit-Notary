envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:12Z

# Candidate lesson: AsciiDoc attribute-list parser missed whitespace after the separator comma

- Source: review-bot finding b22983 (coderabbitai), PR #134, resolved `fixed` in-run (TASK-10, web app twin TASK-12)
- Signal: automated review (remediated in-run)
- Location: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreview.java:68` and its twin `web-app/src/lib/test/scenarioFetch.ts:143-144`

## What happened

The `COLS` / `OPTIONS` patterns matched a named key only directly after the comma. AsciiDoc allows a space after an
attribute-list comma (https://docs.asciidoctor.org/asciidoc/latest/attributes/element-attributes/), so
`[cols="1,1", options="header"]` lost the header and `[options="header", cols="1,1"]` lost the column count.

## Candidate rule

A hand-written parser for a subset of AsciiDoc is checked against the syntax the Asciidoctor documentation permits
(here: optional whitespace before each named attribute), with a test per permitted variant, and the Java renderer and
its TypeScript test twin are fixed together.
