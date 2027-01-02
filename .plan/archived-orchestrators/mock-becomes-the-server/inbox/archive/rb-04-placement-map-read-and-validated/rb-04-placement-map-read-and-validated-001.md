envelope_version=1
sender_type=plan
sender_id=rb-04-placement-map-read-and-validated
epic=mock-becomes-the-server
kind=landing
created=2026-12-27T17:20:02Z

```landing-facts
schema=landing-facts/1
plan_id=rb-04-placement-map-read-and-validated
epic=mock-becomes-the-server
pr=#286
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2351
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=2
review_body_findings_handled=2
sonar_open_new_issues=0
```

# Landing of PLAN-04, the placement map is read and validated by the application

## Deliverables

One pull request, #286, merged through the merge queue as `f0a9b47e`; 22 files. Executor and lane both 0.1.2351.

1. **The map is read.** `PlacementReader` reads `placement` of `audit-notary.yaml`: an entry for every content element
   of `categories`, for `configuration`, `catalogs` and `persons`, an entry of its own for a document type
   (`<element>/<type>`), and a list of entries with `from` days. `AuditNotaryConfiguration.placement()` is a
   `PlacementMap` that answers the repository and the path of an element, or of one of its document types, at an
   instant.
2. **A wrong map is refused**, at the start and by `--validate-config`, each rule with code and pointer. The form of a
   path, the overlap of two paths and the days of a rollover are asked of the library through `RepositoryRules`
   (`placements`, `inForce`), answered by `LibraryRepositoryRules` with `RepositoryRegistry.of`; package `config` holds
   no such rule. Three codes are new in `rest-api.adoc`, _The Codes of a Violation_: `PATH_OVERLAP`, `NO_ROLLOVER`,
   `ROLLOVER_DAY`. The rows of `REFERENCE_NOT_FOUND`, `ENTRY_MISSING`, `UNKNOWN_CATEGORY`, `UNKNOWN_KIND`, `PATTERN`,
   `UNKNOWN_PROPERTY` and `RESERVED_ID` name their use in `placement`.
3. **Every configuration of the repository has a map:** the example of the unit tests and both configurations of the
   integration tests. `test-server` does not exist on `main` (PLAN-01 had not landed at the merge), so it has none: the
   plan that lands it owes its configuration a map.
4. **Tests and pages.** `PlacementRulesTest` (48 rows of refused maps, each with code and pointer, and a test per form
   of an entry), `LibraryRepositoryRulesTest`, `EntryPointTest.validatePlacement` (the six cases of "Done when", exit
   code 1). `configuration.adoc` (_Placement_, _Validation_, _State of the Bootstrap_), `audit-notary/README.adoc` and
   ADR-0008 say what is built; the record's _Implementation Order_ has "The map in the server" as part 1, and part 2
   names the rights as open.

Evidence at the merged head `fa46f28a`: module tests 476, 0 failures; integration tests 27, 0 failures, in the native
image, where the invalid fixture reports six violations of its map; all checks green; Sonar 0 open issues and 0
hotspots, quality gate `OK`, coverage of the new code 99.7 %; AsciiDoc validation of the four changed pages with no new
finding against `main`, link check 0 broken links.

## Hypotheses

- **H1, confirmed.** The library can be asked about paths and days without opening a repository:
  `RepositoryRegistry.of(List<StoreRepository>, RemotePolicy)` refuses with `MALFORMED` and a detail
  `repositories[<i>]: <problem>` (`git-store/.../RepositoryRegistry.java:102-126` and `:128-166`). It names the first
  refusal only, so `LibraryRepositoryRules.placements` asks again without the refused entry until the rest is taken.
- **H2, confirmed with a list.** Three rules of _Validation_ need more than the file and are not built: the alias of a
  deleted repository (`repository-deletions.yaml`), the placement history with the `catalogs` entry that differs from
  the applied one (the applied configuration), and the path of the `configuration` entry against
  `audit-notary.configuration.path` (a start setting that is not built). `configuration.adoc`, _State of the
  Bootstrap_, names them.

## Findings

- The library checks the form of a path, the days and the overlap entry by entry, and the missing start of a rollover
  only once every entry has passed (`RepositoryRegistry.java:107-120`). The order of the violations of one run follows
  from it.
- The library refuses an overlap between two entries of one alias in one repository as well, and takes the empty path
  as the root, which lies around every other path. `configuration.adoc`, _Placement_, now says both consequences: an
  element alone in its repository may lie at the root, and a document type's entry needs a path of its own in the
  repository of its element.
- `QueryStringLogTest.closedByClient` (package `web`, not changed here) failed once in a run of the module tests at a
  machine load of 39 (`expected: <1> but was: <2>`), and passed in the quality gate run after it, in the integration
  build and in CI. It looks dependent on timing; nothing was changed for it.
- Sourcery did not review: its monthly allowance of reviewed lines was used up.
- No file under `web-app`, `web-e2e` or `web-mock` changed, so no run of `e2e-sweeps.yml` was read.

## Decisions taken without asking

- The three new codes and the extended rows of the register, as listed above.
- Every content element of `categories` needs an entry, switched on or off.
- The default path of a document type's entry is its key, `<element>/<type>`.
- A content element with the id `configuration` is refused as `RESERVED_ID` at `/placement/configuration`: one key
  cannot place both the configuration area and the element. `ModuleRegistry.RESERVED_IDS` is unchanged.
- The library is asked with names that stand for the key and for the alias of the repository, because a placement is
  compared by the alias of its repository and never by its remote. The person entries are asked at the path `persons`
  and first, so that the entry whose path holds their files is the one refused.
- The entry in force at an instant is asked of the library too (GDR-STORE-31), so a `PlacementMap` built with
  `RepositoryRules.NONE` names no place. `PlacementMap` is a class, not a record, so that the rules are no component.
- A key with an entry that cannot be read still has its other entries checked; that such a key has no entry to start
  with is not reported when the unread entry may be that one.
- `LoginServiceTest` (package `security`, the area of PLAN-01) changed in one line, the constructor of
  `AuditNotaryConfiguration`.
- The example configuration of the unit tests has its `placement` after `rights`, because existing tests cut the file
  between `repositories` and `rights`.
- No commit carries an attribution trailer: the instructions of the session forbid them.
- CodeRabbit reviewed `b22873ba`. No reviewer made a full review of `5f382c6d`, `e17b05a5` and `fa46f28a`, which fix
  its four findings; it read `5f382c6d` when it answered its thread and confirmed the fix. Its review counts under
  `review_complete_after_handling`.
- The head `fa46f28a` has no `verify -Ppre-commit` run of its own: that gate was green at `e17b05a5`, and `fa46f28a`
  adds what it rewrote (one moved import, two reindented lines of a test) and one sentence of ADR-0008. The
  integration-test build and CI compiled and tested `fa46f28a`.

## Questions asked

None.

## Residue

- `test-server`'s configuration needs a `placement` map when PLAN-01 lands: every element explicitly, in the
  repositories its scripted answers name. Without it the application refuses that configuration with `REQUIRED` at
  `/placement`.
- A document type switched off by `exclude-kinds` is still accepted as a key `<element>/<type>`: the reader asks the
  definition of the element, not what is switched on. The pages say "a document type its element does not have", which
  this meets; whether a switched-off type should be refused is open.
- An unknown or refused content element also gets `ENTRY_MISSING` at `/placement/<id>` (four expectations of
  `ContentRulesTest` were extended for it): one mistake in `categories` gives two violations.
- The three rules of H2 remain to be built with the applied configuration.
- For the runbook: the first module test run failed to compile because an anonymous implementation of the changed
  interface in a test was missed, and this happened a second time after the review's fix changed the signature again.
  A search for every implementer and caller before each submit would have saved two queue waits of 4 to 25 minutes.
- For the runbook: `@CsvSource` trims a column, so a YAML line lost its indentation; one run of the module tests.
- For the runbook: the builds of this session waited in the queue between 3 and 25 minutes each, about two hours
  together over twelve builds.
