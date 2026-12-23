envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:24:08Z

component=doc-deployment
category=bug
source_signal=automated_review (remediated finding)
source_record=pr-comment 734c8f, coderabbitai @ doc/concepts/deployment.adoc:149, resolution fixed in 50f2ca78

# The docker run recipe assumed the container inherits the CI runner's environment

## Context

The `--validate-config` recipe ran the application image with `docker run` and relied on configuration placeholders whose values exist only in the CI runner's environment. A container does not inherit that environment, so the placeholders would be unresolved or fall back to defaults.

## Fix

The recipe cites the docker run reference, states that the container does not inherit the runner's environment, and passes the settings with `--env-file <settings.env>` or one `-e` per variable. No file mount is added, because the offline check validates only the form of a `file:` reference.

## Proposed rule

A container recipe in the documentation names how each setting reaches the container and cites the docker run reference for it.
