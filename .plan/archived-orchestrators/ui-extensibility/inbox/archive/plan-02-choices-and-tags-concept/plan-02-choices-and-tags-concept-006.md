envelope_version=1
sender_type=plan
sender_id=plan-02-choices-and-tags-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T11:14:32Z

## Candidate lesson: a new documentation rule leaves contradicting restatements in neighbouring documents

- Plan: plan-02-choices-and-tags-concept (PR #154)
- Signal source: automatic-review; 11 coderabbit inline findings remediated in run (`--type pr-comment --resolution fixed`): f66923, 158d9b, 618931, 8d3df2, 1dfa39, 750431, 34f439, 60b669 (first review on 4147264), c3d6ac, 62ca87, ce1284 (second review on 471d854)
- Suggested component: project-local (Audit Notary documentation, `doc/concepts` and `doc/specification`); possibly plan-marshall:phase-3-outline for the sweep obligation
- Suggested category: improvement

### What happened

Every one of the 11 findings was the same shape: the plan introduced or sharpened a rule in one document, and another document that restates the same field or behaviour was left contradicting it. Examples:

- AUN-IR-1 made a notification recipient a catalog reference, while the REST schema, its prose and the mock data still said free text up to 200 characters (8d3df2, then c3d6ac).
- AUN-DIR-5 required `data-class:<id>` references, while the service example in `service-catalog.adoc` still showed plain names (1dfa39).
- A read-only module catalog had no refusal in the catalog write rows of the REST API (34f439).
- The new `gdr-tag` format had no rule in the form dispatch table of `web-app.adoc` (60b669).
- The catalog order rule contradicted itself within one REST paragraph (750431); the organisation literal fell foul of AUN-DP-2's reference check (f66923).
- A concept page described a required disclosure as built behaviour ("say so" instead of "must say so", 158d9b).
- Tag field rules were ambiguous between assignment and filters (62ca87, ce1284).

Four of them needed loop-back fix tasks (TASK-006..009), and the fixes themselves drew three more findings on the next review.

### Rule

When a documentation deliverable introduces or changes a rule for a field, a format or a behaviour, list every place that restates it (REST schema and examples, form dispatch table, concept examples, mock fixtures, use cases) and change each or mark it PROVISIONAL in the same deliverable. Concept pages state not-yet-built behaviour with "must".

### Suggested correction

Add the restatement sweep as a step of outline authoring for doc deliverables that define rules, and consider a per-task check that searches for the field name across `doc/` before the task is marked done.
