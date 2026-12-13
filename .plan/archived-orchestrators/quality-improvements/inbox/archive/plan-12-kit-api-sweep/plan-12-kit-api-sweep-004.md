envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:37Z

component=audit-notary-web-e2e-maven
category=improvement
source=qgate 06d683 (4-plan, resolution accepted)

# web-e2e/unit/ is attributed to no module, and test-impl mapping has no web-e2e/unit/ row

The new file web-e2e/unit/ports.test.js (module_testing TASK-12) resolved to no module, because audit-notary-web-e2e-maven declares no sources or tests path; its sibling implementation TASK-11 (web-e2e/tests/helpers/ports.js, playwright.config.js, README.adoc, package.json) resolved to audit-notary-web-e2e-maven. module_mapping_validator reported a mismatch for a pairing that is intentional (same directory, run from npm run lint).

## Follow-up owed

Either declare the test path (web-e2e/unit/) on the audit-notary-web-e2e-maven module in the architecture data, or add a row web-e2e/unit/ -> web-e2e/ to doc/developer/test-impl-mapping.adoc. Accepted here because the doc was outside the plan's deliverables.
