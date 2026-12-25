envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:11Z

## Candidate lesson: scope-creep warning on planned fixture widening (TASK-1)

- Source: Q-Gate finding 0a3c4f, phase 5-execute, rule scope_creep_warning (plan-marshall:phase-5-execute:scope_creep_check), severity warning
- Resolution in run: accepted

### What happened

The scope-creep check flagged 6 files outside the declared scope (threshold 5): the six mock scenario files
web-mock/src/main/resources/scenarios/{category-admin,degraded,empty,first-login,local,release}.json.
They were a planned widening logged at TASK-1: the scenarios that already serve
GET /api/v1/catalogs/{catalog} now also serve GET /api/v1/catalogs.

### Possible lesson

When a new endpoint must be served by every scenario profile that serves a sibling endpoint, the outline should
list those profile files as affected files up front, so the widening is declared and not detected as scope creep.
