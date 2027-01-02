# PLAN-02: The rights per content element in the application

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

ADR-0008 places the data by a map: by default one repository for the persons and one for everything else, with rights per content element. Its order had the mock first; now the server builds it, and the test server shows it. The configuration does not say today which repository holds a content
element, so neither the rail nor any document can be served before this. PLAN-04 reads and validates the map; this plan grants the rights by it, which completes part 2 of the record's _Implementation Order_ without the documents, which nothing reads yet.

## Deliverables

1. **The rights.** `rights` maps a group to `{element, actions}`, for a content element, `configuration` or `catalogs`; `RightsMapper` answers by element. One service method says whether a user may read an element, and every later reading path uses it. `administer-categories`, which only `configuration` takes, joins the enum `Action` (`configuration.adoc`, the key `rights`); `administer-configuration` does not, because it comes from the service level.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-security
   - Persona: implementer
2. **The session.** `GET /api/v1/session` carries the rights per content element, as its row then states. The scripted lenses still derive their rights from a repository's alias (`web-app/src/lib/documents/categories.ts`, `lib/samm/rights.ts`, `lib/catalogs/catalogs.ts` and others read `session.rights`). The test server already takes the member `rights` from the scenario, per repository (`ScriptedAnswers.session`, and the row of the session in `answers.txt`): that stays until the areas move, and the rights per element the application answers are not hidden by it.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus
   - Persona: implementer
3. **The seed's configuration.** The test server's configuration, which PLAN-01 left with every element in `samm-assessments` as the least the application accepts, places every element explicitly in the repositories the scripted answers name, so that they stay true, and grants its groups their rights per element; each area moves to the default layout with its own step. The configurations of the integration tests use the default layout.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
4. **The tests and the pages.** A user with one element of a shared repository who is refused the other. `configuration.adoc`, `authentication.adoc` (AUN-AUTH-2), `data-protection.adoc`, `rest-api.adoc` and ADR-0008 say what is built. The passages that still call the map "not built" after PLAN-04 are corrected with them (`landings/PLAN-04.md`, L2-2 to L2-6): `data-protection.adoc` (_Not built yet_), `directory.adoc` (the `persons` entry), `rest-api.adoc` ("until `placement` is built" and "until the placement map is built", four places; the first also says that a server refuses an unknown key, which it ignores), and in ADR-0008 the dated entry that part 6 still lists although part 1 built it, and the open point that names "the part that builds the placement map".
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
- After the merge the run of `e2e-sweeps.yml` at the merge commit is read, both results, and named in the landing message, also when no file under `web-app`, `web-e2e` or `web-mock` changed: the suite runs against the application (`landings/PLAN-01.md`, L2-2).
- **Size:** about 40 files.

## Owner's Choices

1. The default layout and the rights per element are decided (2026-12-09), and ADR-0008 is _Accepted_ (2026-12-25).
2. The map is built in the server and not in `web-mock`; PLAN-10 of `configurable-content-implementation` is replaced by this plan and the steps after it. Approved 2026-12-27.

## Done when

- No entry of `rights` names a repository, and one that does is refused.
- With two elements in one repository, a user with the right on one of them is refused the other, by the one service method.
- The integration tests pass with the repositories `persons` and `content` only.
- Both end-to-end targets pass against the test server.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `RightSettings` holds a repository alias, and `RightsMapper` answers per alias, read at `dae3ab74`.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: config/RightSettings.java:21 record RightSettings(String repository, Set<Action> actions); RightsMapper answers per alias; unchanged since f0a9b47e
- OBSERVED: `RightsMapper` stays the application's after Token Sheriff's session layer (ADR-0004, _Decision_), so changing it does not wait for that layer.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: doc/adr/0004:59 keeps RightsMapper as the application's own; unchanged since f0a9b47e
- HYPOTHESIS: the web app can ignore the rights per element until its areas move; compare `web-app/src/lib/api/types.ts` and the readers of `session.rights`.
  - verdict: corroborated | checked_at: 332e35dd | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: the readers compare right.repository; access.ts:32 reads only whether the list is empty (landings/PLAN-02.md, L1-2)
- HYPOTHESIS: the groups of the scenario's user, which the test login puts into the session (`test-server/.../LiveSessions.java`), suffice to grant the rights per element from the test server's configuration.
  - verdict: corroborated | checked_at: 332e35dd | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: every scenario group is granted but visitors, on purpose; one grant per group cannot follow each scenario (landings/PLAN-02.md, L1-1, L1-3)

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/security/RightsMapper.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/service/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/web/SessionResource.java`
- OBSERVED: `audit-notary/src/test/`
- OBSERVED: `integration-tests/src/`
- OBSERVED: `integration-tests/scripts/seed-remotes.sh`
- OBSERVED: `test-server/src/`
- OBSERVED: `test-server/config/`
- OBSERVED: `test-server/README.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/authentication.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-01, PLAN-04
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
