envelope_version=1
sender_type=plan
sender_id=plan-02-choices-and-tags-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T11:14:20Z

## Candidate lesson: a repo-wide link constraint must be carried into every deliverable that touches an affected file

- Plan: plan-02-choices-and-tags-concept (PR #154)
- Signal source: 3-outline Q-Gate findings e9a423 (scope_criterion_validator, under_coverage, deliverable 2) and 67da9d (request_alignment, deliverables 3 and 5); both resolved in run (`taken_into_account`)
- Suggested component: plan-marshall:phase-3-outline (deliverable authoring against request constraints)
- Suggested category: improvement

### What happened

The request carried a constraint: library links use `doc/requirements/git-forms.adoc`, not the broken `doc/specification/git-forms.adoc`, and a success criterion said the changed files contain no link to the broken path. The first outline fixed the broken link only in `data-protection.adoc` (AUN-DP-2). The Q-Gate's literal content search found the broken form in six of the seven files deliverable 2 changes, in `rest-api.adoc` (4 matches, deliverable 3) and in `02-documents.adoc` (3 matches, deliverable 5). The validator caught it; the outline re-dispatch added the link fix to D2, D3 and D5 and kept the 11 files outside the plan out of scope.

### Rule

When a request states a constraint over a pattern (a broken link, a retired term) and a success criterion checks "the changed files contain no X", the outline author runs the literal search over every file the deliverables change and puts the fix into each deliverable's Change per file, or narrows the criterion explicitly. The criterion is evaluated over changed files, so every touched file inherits the obligation.

### Note

The validator worked as designed; the lesson is about catching it at authoring time and saving a Q-Gate round trip.
