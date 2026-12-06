envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:36Z

component=audit-notary-web-e2e-maven
category=improvement
source=qgate 8e9f0d (4-plan, resolution accepted)

# test-impl mapping has no row for e2e tests under web-e2e/tests/ against views under web-app/src/lib/views/

module_testing TASK-10 (web-e2e/tests/reports.spec.js, web-e2e/tests/helpers/reports.js) paired with implementation TASK-9 (the report views in web-app/src/lib/views/reports/). The modules differ and doc/developer/test-impl-mapping.adoc only has the web-app/src/lib/ row, so module_mapping_validator reported a mismatch. The cross-module e2e assertion (document.activeElement) is intentional.

## Follow-up owed

Add a row to doc/developer/test-impl-mapping.adoc: test web-e2e/tests/ -> implementation web-app/src/lib/views/, with its reason. The doc was outside this plan's deliverables, so the finding was accepted and reported to the operator as a follow-up; it will recur on every plan that pairs an e2e spec with a view.
