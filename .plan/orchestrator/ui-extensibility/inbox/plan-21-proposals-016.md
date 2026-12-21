envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:24:12Z

component=doc-use-cases
category=bug
source_signal=automated_review (remediated finding)
source_record=pr-comment 12bdb6, coderabbitai @ doc/use-cases/09-categories.adoc:465, resolution fixed in 50f2ca78

# Schema version recorded with a document did not cover module documents

## Context

Deliverable 4 recorded the version of the category definitions (the configuration revision) with each saved document. Module definitions ship with the application, not in the configuration area, so a configuration commit cannot identify the schema of an older module document.

## Fix

Open Points, point 2: for a module document the schema version is the release of the application that shipped the schema; the proposal to libraries-iteration-2 now asks that a save records both the configuration revision and the application release.

## Proposed rule

When a design records "the version of the definition" with data, check each source the definitions come from (configuration area, application release) and record an identity for each.
