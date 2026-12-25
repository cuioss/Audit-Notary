envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:29Z

## Candidate lesson: web-app unit tests read web-mock fixtures, but no test-impl-mapping row says so

- Source: Q-Gate finding e42930, phase 4-plan, module_mapping_validator, deliverable 3
- Resolution in run: accepted

### What happened

Task 6 declares web-app unit tests (catalogs.test.ts, api/client.test.ts, directory/directory.test.ts,
forms/services.test.ts, views/catalogs/lens.test.ts; audit-notary-web-app-maven); sibling task 5 declares the
web-mock fixtures web-mock/src/main/resources/scenarios/data/catalogs-*.json (audit-notary-web-mock). The tests
read those fixtures through web-app/src/lib/test/scenarioFetch.ts. Accepted as intentional; no mapping row added
("plan-specific").

### Possible lesson

The scenarioFetch.ts route from web-app tests to web-mock fixtures is a standing project structure, not a one-off.
A row in doc/developer/test-impl-mapping.adoc (web-app/src/lib/ against web-mock/src/main/resources/scenarios/data/)
would make the validator accept it permanently. Together with 3160f9 this is the second accepted-as-plan-specific
pairing in one plan.
