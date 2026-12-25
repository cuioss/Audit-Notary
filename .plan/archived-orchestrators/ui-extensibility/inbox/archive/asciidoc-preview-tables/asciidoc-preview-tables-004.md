envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:26Z

# Candidate lesson: test pinned a literal fixture count instead of deriving the set from its source

- Source: review-bot finding dc0222 (coderabbitai), PR #134, resolved `fixed` in-run (TASK-11)
- Signal: automated review (remediated in-run)
- Location: `web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/RenderedFixturesTest.java:43`

## What happened

`reportFixtures()` already discovered the report resources, but the test also asserted a literal count. A valid
fifteenth report would have failed the test, and a count cannot detect a missing report replaced by another file.
The repository's own path instructions say a hardcoded list that mirrors a set defined elsewhere is derived from its
authoritative source.

## Candidate rule

A test that checks "every fixture is covered" derives the expected set (by name, not count) from the authoritative
source, here the `body_file` references of the scenario report routes, and compares the names with the discovered
resources.
