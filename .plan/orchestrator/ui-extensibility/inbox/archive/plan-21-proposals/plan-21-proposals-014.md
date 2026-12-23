envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:24:10Z

component=doc-specification
category=bug
source_signal=automated_review (remediated finding)
source_record=pr-comment 5c6622, coderabbitai @ doc/specification/architecture-and-modules.adoc:343, resolution fixed in 50f2ca78

# A drift metric could not measure the deadline it was said to measure

## Context

AUN-GEN-5 introduced a time-boxed confirmed activation (an exception with an end date) and the re-check metric `audit_notary_documents_failing_schema` counted per document type. The count stays the same before and after the end date, so it could not show an overdue exception.

## Fix

The metric now carries the label `overdue`, true for a document that still fails after the end date of its recorded exception.

## Proposed rule

When a requirement promises that something is measurable, name the signal that changes value when the condition occurs; a count that is invariant under the condition does not measure it.
