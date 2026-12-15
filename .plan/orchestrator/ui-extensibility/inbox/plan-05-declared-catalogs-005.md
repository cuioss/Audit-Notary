envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:25Z

## Candidate lesson: module_mapping_validator flags an intentional test-against-register pairing

- Source: Q-Gate finding 3160f9, phase 4-plan, module_mapping_validator, deliverable 2
- Resolution in run: accepted

### What happened

Task 4 (module_testing) declares web-mock/src/test/java/.../DirectoryAndCatalogsTest.java (audit-notary-web-mock),
its sibling implementation task 3 declares doc/specification/rest-api.adoc (documentation). The pairing is
intentional: the mock test compares the register's schema block in rest-api.adoc with catalog-schema-service.json.
No row was added to doc/developer/test-impl-mapping.adoc because the pairing was judged plan-specific.

### Possible lesson

If DirectoryAndCatalogsTest keeps reading rest-api.adoc (a register-drift test), the pairing is not plan-specific
but permanent; a test-impl-mapping row (web-mock/src/test/ against doc/specification/rest-api.adoc) would stop the
validator from raising it on every later plan that touches both.
