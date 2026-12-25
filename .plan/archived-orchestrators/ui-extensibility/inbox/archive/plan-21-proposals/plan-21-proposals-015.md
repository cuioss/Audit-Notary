envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:24:11Z

component=doc-specification
category=bug
source_signal=automated_review (remediated finding)
source_record=pr-comment 9c4c81, coderabbitai @ doc/specification/web-app.adoc:575, resolution fixed in 50f2ca78

# The limit of the same-keys test was overstated

## Context

Deliverable 7 of PLAN-21 was to state the limit of each presence check in one sentence. AUN-WEB-7 still implied the same-keys test proves every key the web app needs is in the catalogue. A key that both languages omit passes; the app builds `due.group.overdue` dynamically and the dynamic-prefix check requires only one `due.group.` key.

## Fix

AUN-WEB-7 now says the test shows that no key is missing from one language, not that every needed key is present, nor that a translation is adequate.

## Proposed rule

A sentence about a test's limit states what the test cannot detect with one concrete passing counter-example, not only what it detects.
