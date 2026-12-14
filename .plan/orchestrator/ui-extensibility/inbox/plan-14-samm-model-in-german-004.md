envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:35:07Z

component=doc-specification
category=anti-pattern
source_signal=automated_review
source_record=pr-comment 82171e (PR #155, coderabbitai, doc/specification/category-samm.adoc:153, fixed by TASK-18)

# The specification presented safeguards with no mechanism as if they were enforced

## Context

PR #155 described in `doc/specification/category-samm.adoc` (and `configuration.adoc`) that an edit to the official original of the model is refused, that a configuration is validated structurally, and that an unsupported content-language is refused.

## What happened

CodeRabbit found that none of these has a runtime mechanism: `SammModelVariantsTest` checks only the web mock fixtures, and `ConfigurationLoader.java` reads no model variants and no `content-language`. TASK-18 rewrote the pages to say the safeguards are not implemented yet, to name the configuration validator as the implementation boundary, and to state what the test actually checks.

## Proposed rule

A specification sentence that states a refusal or a validation names the class that performs it; when none exists yet, the sentence says "not implemented yet" and names the boundary that will own it. A fixture test is never cited as protection for administrator input.
