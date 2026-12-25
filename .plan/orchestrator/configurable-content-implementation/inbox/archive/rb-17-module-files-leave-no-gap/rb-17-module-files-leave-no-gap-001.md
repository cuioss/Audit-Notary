envelope_version=1
sender_type=plan
sender_id=rb-17-module-files-leave-no-gap
epic=configurable-content-implementation
kind=landing
created=2026-12-25T19:18:10Z

```landing-facts
schema=landing-facts/1
plan_id=rb-17-module-files-leave-no-gap
epic=configurable-content-implementation
pr=#256
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=2
review_body_findings_handled=2
sonar_open_new_issues=0
```

## Deliverables

All four, in pull request #256 (merge commit b0d1c128, the same tree as the tested head c059d9f8).

1. The labels are complete: `ModuleDeclaration.labels`, filled in `ModuleRegistry`, checked in `ModuleFileReader.labels`.
2. No error about a list that could not be read: `CategoryDefinitionReader.read` and `ModuleFileReader.models` answer empty when there is no list.
3. The tests, each seen to fail without the fix; with `phone` and `avoid` taken out of the registry, `ModuleRegistryTest.catalogs` and `labels` failed.
4. The comments of `ConfigurationFiles` cite the Javadoc of `DeserializationFeature` and the source of `YAMLParser` at 2.21.9; the two rows of the pages.

No module file of the tests or of the integration tests was changed.

## Hypotheses

- Confirmed: the examples of the concept list every field and value the modules' logic turns on. They equal the `enum`s of the mock's `categories-incident-reports-schema.json`, `categories-isms-schema.json` and `categories-threat-models-schema.json`; `scope.subject` has no schema `enum` and equals `module-samm.json:143`. No difference.
- The two module file directories of the expected surface needed no change.

## Findings

- At c059d9f8: `verify -Ppre-commit` green with 1761 tests and no rewrite; `verify -Pintegration-tests -pl integration-tests -am` green with 355 tests, 27 against the native image; CI green on Java 25 and 27; Sonar 0 open, quality gate OK, 98.6 % coverage on new code.
- The first gate run at c059d9f8 failed in the web app: `persons.test.ts`, "takes at most 100 persons at once", passed its 15 s limit at a load of 95 with two builds of other projects beside it. No file of the web app is in the diff, CI passed the same head, and the rerun on a quiet machine was green. The test is close to its limit under load.
- No file under `web-app`, `web-e2e` or `web-mock` changed, so no reading of `e2e-sweeps.yml` is owed.
- cuioss/git-document-repository#236 removed `RepositoryRegistry.find` from the 0.1.0-SNAPSHOT at about 16:47 UTC on 2026-12-25; CI compiled no branch of Audit-Notary after it. Repaired in #256 (`RepositoryService.gitDirectory` searches `repositories()`). The new library version lets several aliases share one repository; the application still keeps one clone directory per alias.
- CodeRabbit reviewed 2674bff1: one inline finding, right and fixed in 3013752b (a directory that can be listed and not searched); two body findings (one shared declaration of the label values; a check against the mock's schemas), answered and not followed. `review-gate` counts 0 body findings, my count is 2. Sourcery did not review: its monthly quota is used up.

## Decisions taken without asking

- Executor 0.1.2304 with lane 0.1.2312: distance 8, continued.
- The pattern of deliverable 2 is fixed in the whole package: `parts`, `tailoring`, the catalogs, `rail` against `categories`, `rights` against `repositories`, and the directories `categories/` and `modules/`. 18 files instead of about 12.
- `audit-notary/README.adoc` names the label fields among what `ModuleRegistry` lists.
- Commits and pull request carry no attribution lines (instruction of the session).
- 3013752b was verified by CodeRabbit in the thread, not by a full review. The merge c059d9f8 (documents of #252 from `main`) was seen by no reviewer.
- The full builds of this machine were run one at a time by agreement with the sessions of the other plans.

## Questions asked

None.

## Residue

- `configuration.adoc` (left alone, PLAN-11): _Validation_ needs a sentence that a module file is refused for a label field its module does not declare, for a declared field or value it does not list, and for a value the field does not have; _Module Files_ does not say that the label list is complete.
- `rest-api.adoc` (one row only by the spec): the rows `REQUIRED`, `ENUM` and `UNKNOWN_PROPERTY` do not name the label fields.
- False follow-on reports of another kind, older than this plan: `SESSION_LIFETIME` beside an unreadable `idle-timeout` or `max-lifetime` (`PolicyReader.web`); the warning `FUNCTION_EMPTY` when practices are missing (`ModuleFileReader.practices`); references to an entry whose own id cannot be read.
- The violations of missing label fields and catalogs come in no fixed order (`Map.copyOf` in `ModuleDeclaration`).
- No test compares the registry with the mock's schemas.
- Runbook: a local gate does not see a changed library snapshot while `~/.m2` holds an older one.
