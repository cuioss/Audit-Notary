envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:35:30Z

component=web-mock
category=anti-pattern
source_signal=automated_review
source_record=pr-comment ebe12b (PR #155, coderabbitai, web-mock/README.adoc:313, fixed)

# A mock state documented as answering like `ready` lacked ready's links

## Context

PR #155 added the scenario state `content-language-de` to `workshop.json` and wrote in `web-mock/README.adoc` that it answers every other request as `ready` does.

## What happened

CodeRabbit showed that the state has only two GET routes and no links. `POST /api/v1/samm/scopes` returns 201 in `ready` through its `create-scope` link, but 404 in the German state. The README now says the state is answered by the scenario-level routes, not by the links of `ready`.

## Proposed rule

A new scenario state that is described as "like state X" must either copy X's links or the README must state that writes offered through X's links are not answered there. Check the `links` block of the referenced state before writing the comparison.
