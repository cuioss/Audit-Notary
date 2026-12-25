envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:35:14Z

component=doc-specification
category=anti-pattern
source_signal=automated_review
source_record=pr-comment 58d666 (PR #155, coderabbitai, doc/specification/rest-api.adoc:2481, fixed)

# rest-api.adoc stated a request restriction the mock does not enforce

## Context

PR #155 wrote in `doc/specification/rest-api.adoc` that the SAMM model request "admits no query".

## What happened

CodeRabbit showed that `GET /api/v1/samm/models/v2.2.0?lang=de` matches the queryless route, because the mock's `RouteKey.java` checks only the parameters a route lists; unlisted query parameters are ignored, not rejected. The text was changed to say that a query parameter selects no variant and the content language alone does.

## Proposed rule

Before writing a restriction on a request into `rest-api.adoc` ("admits no query", "rejects X"), check the mock's route matching (`RouteKey`) for whether it rejects or ignores; describe ignored input as ignored.
