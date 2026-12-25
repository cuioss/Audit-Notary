envelope_version=1
sender_type=plan
sender_id=plan-02-choices-and-tags-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T11:14:10Z

## Candidate lesson: the REST specification's schema blocks are test input for web-mock

- Plan: plan-02-choices-and-tags-concept (PR #154)
- Signal source: pre-push-quality-gate re-fire after loop-back (2026-12-14T09:30Z, HEAD 1a12ee8); pr-comment finding c3d6ac resolution; warning 1080b2 (documentation paths map to no registered module, whole-tree fallback)
- Suggested component: project-local (Audit Notary: `doc/specification/rest-api.adoc` and `web-mock`), with a possible plan-marshall angle on build-decision for doc-only footprints
- Suggested category: improvement (project knowledge plus a scoping gap)

### What happened

TASK-009 (a loop-back fix for review finding 8d3df2) changed the `recipient` definition in the register-schema block of `doc/specification/rest-api.adoc` to the catalog reference `external:<id>`. The web-mock test `IncidentsTest.shouldCopyTheSchemaOfTheRegister` requires that schema block to equal the mock data file, so the doc-only edit broke a Java test. The per-task checks (asciidoc validate, verify-links) and `build-decision` (`not_necessary`: "plan footprint touches no build_map glob, only documentation changed") did not catch it; only the whole-tree verify at the pre-push gate did. The fix kept the schema block unchanged and stated the designed form in the prose bullet instead (finding c3d6ac resolution).

### Rule

In Audit Notary, a change to a schema block of `doc/specification/rest-api.adoc` is a change to web-mock test input: run the web-mock tests (or the whole-tree verify) for it, and change the mock data file in the same change or leave the block alone.

### Suggested correction

- Project: add `doc/specification/rest-api.adoc` to the build map of the web-mock module so `build-decision` owes a build for it, or record the coupling as an architecture hint on web-mock.
- plan-marshall: a doc-only footprint that maps to no module currently yields `not_necessary`; consider treating files read by tests (known test resources outside `src/`) as buildable inputs.
