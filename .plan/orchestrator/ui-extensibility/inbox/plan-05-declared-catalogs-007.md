envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:32Z

## Candidate lesson: CodeRabbit review of PR #166 (head c3d402d) found 21 items, fixed in TASK-13

- Source: pr-comment finding 8fd896 (review_body by coderabbitai, PR #166), resolution fixed, fix task 13, fix commit 7d8a063
- Signal: automated review, remediated in run

### What happened

Fixed: an empty or malformed 200 answer of GET /api/v1/catalogs left the declared-list read rejected and the
pending promise cached (catalogs.ts); the retired data-class entry was missing from the retired-entry e2e loop;
five Catalogs sweep rows had no readiness selector; web-mock/README.adoc, testing.adoc and rest-api.adoc did not
state the first-login 403 of the catalog index, the entry coverage per mock profile (several profiles declare eight
catalogs but route only some, answering 404 MOCK_NO_ROUTE), or that a single-catalog picker reads its catalog
directly.

Not changed, with reason: the "derive the mirrored list from its source" points (outage routes, colour enums,
notification-channel ids, catalogs-* fixture lists, test vocabularies) stay static fixtures guarded by drift tests;
CatalogPicker group key collision and PersonPicker locale refresh accepted as rare cases.

### Possible lessons

1. A store that caches a pending request must clear it on every failure path, including a conversion error inside
   the success callback, and validate the JSON shape before committing.
2. A sweep row for a lazily loaded view needs a state-specific readiness selector.
3. When a profile declares a catalog, it must route it (or the docs must state the reduced coverage).
4. Recurring reviewer pressure: the path instruction "derive mirrored lists" collides with the project's accepted
   static-fixture-plus-drift-test approach; the instruction or the learning may need reconciling.
