envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:35:46Z

component=web-mock
category=anti-pattern
source_signal=automated_review
source_record=pr-comment c4ad56 (PR #155, coderabbitai, SammModelVariantsTest.java:267, fixed by TASK-20)

# Tests mirrored the derived language set as a hard-coded literal

## Context

PR #155 added assertions in `SammModelVariantsTest` and `ConfigurationAdminTest` that the `content-language` enum of the configuration schema lists the supported languages.

## What happened

`modelLanguages()` already derives the authoritative language set from the model files, but both tests asserted the enum against a hard-coded literal. Adding a model variant and updating the schema would still fail until someone edited the literal. TASK-20 made both tests assert against the derived set.

## Proposed rule

When a test checks that two inventories agree, derive the expected set from the authoritative source at run time and compare; never add a third, hand-maintained copy in the test.
