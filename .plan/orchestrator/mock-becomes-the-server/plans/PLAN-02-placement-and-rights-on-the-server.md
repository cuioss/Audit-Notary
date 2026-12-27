# PLAN-02: The placement map and the rights per content element in the application

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

ADR-0008 places the data by a map: by default one repository for the persons and one for everything else, with rights per content element. Its order had the mock first; now the server builds it, and the test server shows it. The configuration does not say today which repository holds a content
element, so neither the rail nor any document can be served before this. This plan is part 2 of the record's _Implementation Order_, without the documents, which nothing reads yet.

## Deliverables

1. **The map.** `placement` in `audit-notary.yaml`, as `configuration.adoc`, _Placement_, states it: every content element, the configuration area, the catalogs and `persons` at a repository and a path; the validation of the map with the codes of the register, by the application and by `--validate-config`. The rules on paths and dated entries are the library's (GDR-STORE-30, GDR-STORE-31), called and not written again.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The rights.** `rights` maps a group to `{element, actions}`, for a content element, `configuration` or `catalogs`; `RightsMapper` answers by element. One service method says whether a user may read an element, and every later reading path uses it.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-security
   - Persona: implementer
3. **The session.** `GET /api/v1/session` carries the rights per content element, as its row then states. The scripted lenses still derive their rights from a repository's alias: until its area moves, the test server adds the old member, computed from the map, and the list of the ratchet names it.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus
   - Persona: implementer
4. **The seed's configuration.** The test server's configuration places every element explicitly in the repositories the scripted answers name, so that they stay true; each area moves to the default layout with its own step. The configurations of the integration tests use the default layout.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
5. **The tests and the pages.** A test per rule of the map with its code and pointer; a user with one element of a shared repository who is refused the other. `configuration.adoc`, `authentication.adoc` (AUN-AUTH-2), `data-protection.adoc`, `rest-api.adoc` and ADR-0008 say what is built; the record's _Implementation Order_ has the server in the place of the mock.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: module-tester

## Standing Constraints

- No third-party dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- ADR-0004: `security/SessionStore`, `LoginTransactions`, `LoginService`, `web/RequestGate`, `web/Cookies` and `web/AuthResource` get no new capability.
- Nothing for tests goes into the module `audit-notary`: no profile, no switch, no route. A seam it gets is one production needs as well (a clock, a service interface).
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- The configuration area is still read from the mounted directory; its place in a repository comes with the step that saves it.
- **Size:** about 60 files. Above 100: the map first, then the rights and the session.

## Owner's Choices

1. The default layout and the rights per element are decided (2026-12-09), and ADR-0008 is _Accepted_ (2026-12-25).
2. The map is built in the server and not in `web-mock`; PLAN-10 of `configurable-content-implementation` is replaced by this plan and the steps after it. Confirmed with the landing of this spec.

## Done when

- A configuration without `placement`, with an unknown alias, a missing element or overlapping paths is refused with the register's code at its pointer, and `--validate-config` ends with 1 for each.
- No entry of `rights` names a repository, and one that does is refused.
- With two elements in one repository, a user with the right on one of them is refused the other, by the one service method.
- The integration tests pass with the repositories `persons` and `content` only.
- Both end-to-end targets pass against the test server.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `RightSettings` holds a repository alias, and `RightsMapper` answers per alias, read at `dae3ab74`.
- OBSERVED: no class of `audit-notary/src/main` reads `placement`: `ContentSettings` holds the language, the elements, the rail and the parts, read at `dae3ab74`.
- OBSERVED: `RightsMapper` stays the application's after Token Sheriff's session layer (ADR-0004, _Decision_), so changing it does not wait for that layer.
- HYPOTHESIS: the library's checks on paths can be called without opening a repository, as `RepositoryRules` does for remotes.
- HYPOTHESIS: the web app can ignore the new member of the session until its areas move; compare `web-app/src/lib/api/`.

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/security/RightsMapper.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/service/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/web/SessionResource.java`
- OBSERVED: `audit-notary/src/test/`
- OBSERVED: `integration-tests/src/`
- OBSERVED: `integration-tests/scripts/seed-remotes.sh`
- HYPOTHESIS: `test-server/src/` (built by PLAN-01)
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/authentication.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-01
- Overlaps with: PLAN-19 and PLAN-06 of `configurable-content-implementation` in `rest-api.adoc`, `configuration.adoc`, `data-protection.adoc` and ADR-0008.
- Adjacent to: the configuration area in a repository, the signer (part 4) and the move (part 5) of ADR-0008.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-02-placement-and-rights-on-the-server.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
