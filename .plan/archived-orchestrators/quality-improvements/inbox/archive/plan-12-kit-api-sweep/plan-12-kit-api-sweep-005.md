envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:38Z

component=plan-marshall:phase-3-outline
category=improvement
source=qgate 9cfc20 (4-plan, resolution fixed)

# Absence criterion "no X appears in dir" matched an explanatory comment in an untouched file

Deliverable 4's success criterion "no data-sveltekit-keepfocus appears in web-app/src", operationalized as a content search, hit a comment in web-app/src/lib/views/configuration/configuration.test.ts that names the attribute to explain why it is gone. That file was not among the deliverable's affected files, so the criterion as written would fail on a file the plan never touches. The operator narrowed the criterion to markup use.

## Rule

Phrase an absence criterion against the construct (the attribute used as markup in .svelte files), not the bare string, since explanatory comments and tests legitimately name removed identifiers.

## Related gap

The architecture content inventory does not walk .svelte files, so the same query silently covered only .ts files; a criterion about .svelte markup cannot be checked through it.
