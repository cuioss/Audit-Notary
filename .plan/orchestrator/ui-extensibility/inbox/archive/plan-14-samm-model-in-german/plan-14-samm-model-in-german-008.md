envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:35:38Z

component=web-mock
category=bug
source_signal=automated_review
source_record=pr-comment d770f3 (PR #155, coderabbitai, SammModelVariantsTest.java:164, fixed)

# The structural comparison of model variants required object member order

## Context

PR #155 added `SammModelVariantsTest`, which checks that a translated SAMM model variant has the same structure as the English original.

## What happened

The comparison checked the member names of JSON objects in order, so a translator who reordered a practice object's properties would have the variant rejected although its members and values are unchanged. The structural rule in `doc/specification/category-samm.adoc` requires order only for arrays. The test now compares object member names as sets and keeps the positional comparison for arrays.

## Proposed rule

A JSON structure comparison compares object members as a set (JSON object members are unordered) and arrays positionally, unless the specification says otherwise; derive the comparison from the stated structural rule, not from the order the fixture happens to have.
