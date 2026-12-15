envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:21Z

## Candidate lesson: outline named entry-level members of a REST answer but not its catalog-level members

- Source: Q-Gate finding 1757d9, phase 3-outline, severity warning, file web-mock/src/main/resources/scenarios/data/catalogs-team.json
- Resolution in run: taken_into_account (Tasks 1 and 5 now state every catalogs-<catalog>.json carries the catalog's descriptor and readOnly)

### What happened

The request implements descriptor and readOnly of GET /api/v1/catalogs/{catalog}, and the rest-api.adoc row says
the answer gains the catalog's descriptor and readOnly besides the entry descriptors. Deliverable 3 only added
entry descriptors to the catalogs-*.json lists; D1/D2 described the new list files by entries only.

### Possible lesson

When a deliverable changes a REST answer, check every member the register row (doc/specification/rest-api.adoc)
adds to that answer against the fixtures that serve it, top level as well as per entry.
