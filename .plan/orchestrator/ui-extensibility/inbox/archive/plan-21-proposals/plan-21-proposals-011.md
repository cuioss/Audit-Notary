envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:24:05Z

component=doc-configuration
category=bug
source_signal=automated_review (remediated finding)
source_record=pr-comment dc3571, coderabbitai @ doc/specification/configuration.adoc:494, resolution fixed in 50f2ca78

# "Every other rule is an error" contradicted UNUSED_MESSAGE being a warning

## Context

The new Validation section of `configuration.adoc` listed the warning rules and closed with "every other rule is an error", while line 148 and the category-draft contract already classed UNUSED_MESSAGE as a warning. The blanket sentence would have made it block saves and applies.

## Fix

Validation now names four warning rules, UNUSED_MESSAGE among them, and `doc/specification/rest-api.adoc` gained the UNUSED_MESSAGE row with severity warning.

## Proposed rule

A closed-world sentence ("every other rule is X") is checked against every existing classification of every rule code before it is written; prefer an explicit table of rule code and severity.
