envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:04:08Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility), PR 135 (ADR on code versus structure and one set of names,
merged as 233aea2). The review bot coderabbit raised findings over several rounds; 36 pr-comment findings were fixed in
this run (102 pr-comment findings recorded in total), many through dedicated review-fix tasks (11-30).

## What happened

The fixed findings were mostly consistency defects between the new naming and structure rules and the documents that
already existed, for example:

- AGENTS.md:34 - the naming rule retired the word `kind` without the exemption that `doc/concepts/terms.adoc` keeps for the
  library term, the file name `kinds.yaml` and the REST API JSON key (`doc/specification/rest-api.adoc`).
- `doc/adr/0007-...adoc:145` - the migration rule required only the steps since the previous release, so a release that
  skips versions could not migrate an older configuration (`doc/specification/configuration.adoc`); fixed by TASK-11.
- `doc/concepts/terms.adoc:16` - the German column claimed to be the interface's words, but two rows did not match the
  interface yet.
- Further fixes touched the authentication, deployment and data-protection concept pages, the web-mock configuration
  scenario data and the web-app CategoryOverview view (see the scope-creep candidate of the same plan).

## Candidate lesson

A plan that introduces a project-wide rule (a glossary, a naming rule, a structure ADR) should, before the PR, sweep the
existing documents and code for every place the rule contradicts - the exemptions the glossary itself keeps, wire and file
identifiers, the specification's own examples, and the UI words the interface uses today - instead of letting the review
bot find them one at a time across several review rounds.

## Signal

signal_automated_review_count (36 review-bot findings remediated in run).
