# PLAN-03: The incidents of the mock and the web app follow the register: the repository of a report and a year without one

epic: configurable-content-implementation
workstream: WS-06

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The register states that each incident names the repository that holds it and that a year may name none
(`rest-api.adoc`, _The Years_ and _The Incidents of a Year_). The mock and the web app do not follow: no row of the twelve year lists carries
`repository`, and the web app builds the repository from the year. After a rollover this would read and write in the wrong repository. This plan
brings both to the register; it changes no rule.

## Deliverables

1. **The mock.** Every incident of a year list carries `repository`. The mock serves, as states of its scenarios, a year whose `repository` and
   `retentionEnd` are `null`, a repository with unlimited retention (`retentionEnd` alone is `null`), and a year whose incidents lie in two repositories.
   The drift tests of the fixtures assert the members of the register.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The web app reads the repository, it does not build it.** `repositoryOf(year)` (`web-app/src/lib/incidents/model.ts:39`) goes. A read, a save and the
   revisions of an incident use the `repository` of its row or its read; *New incident* follows the repository of the entry in force today and
   the right `edit` on it, in the year of today and the year before (point 51 of the register). An event is matched by the repositories the lists
   name, not by the prefix `isms-incidents-` (`IncidentsView.svelte:249`).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The years column.** A year with a `null` `repository` is shown with its address and without navigation to a repository; an unlimited
   retention is said in words, and a missing entry is told apart from it. The types `IncidentYear` and `IncidentRow` (`types.ts:1649-1696`) allow `null` and carry
   `repository`.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The tests.** Unit tests for the three states and for an incident of a year that lies in the repository of the next year; an end-to-end test that
   starts an incident for the year before and finds it there; the row of each new state in `web-mock/README.adoc`.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request. When the count passes it, the cut is the one _Size_ names, one part merged after the other.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every change to the look or the interaction goes through `/audit-notary-design`: its rules, its accessibility checklist and its
  screenshot critique, recorded in `doc/development/screenshot-critique.adoc`. Every text exists in English and German.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 45 files; if it passes 100, the mock first.

## Owner's Choices

None is open. The run decides what this spec leaves open and names it in the landing.

## Done when

- Every incident in every `incidents-year-*.json` carries `repository`, and a test of the mock fails for a list without it.
- `git grep -n "isms-incidents-" -- web-app/src ':!*.test.ts'` finds nothing.
- The page shows a year without a repository, one with unlimited retention and one with a date in three different ways, in both languages.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: none of the 80 incidents in the twelve `incidents-year-*.json` carries `repository`, read at `fe938f4f`; `IncidentRow` has no such member (`types.ts:1677-1696`).
  - verdict: corroborated | checked_at: 176e9c59205e2b560732d6314779306b77bbf6dd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: 0 of the 80 rows in the 12 incidents-year-*.json have repository, the file names it once for the year; IncidentRow at types.ts:1677-1696 has no such member
- OBSERVED: `repositoryOf` is used in `IncidentsView.svelte:142,150,231` and `NewIncidentSheet.svelte:102`.
  - verdict: corroborated | checked_at: 176e9c59205e2b560732d6314779306b77bbf6dd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: git grep at 176e9c59: IncidentsView.svelte:142,150,231, NewIncidentSheet.svelte:102; the prefix check at IncidentsView.svelte:249
- HYPOTHESIS: the read of one incident carries `repository` already — confirm at the generic document read and at `incident-*.json`.
  - verdict: corroborated | checked_at: 176e9c59205e2b560732d6314779306b77bbf6dd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: all 58 files incident-*.json of the mock name repository

## Expected Surface

- OBSERVED: `web-mock/src/main/resources/scenarios/`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentFixtures.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentsTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentStatesTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/StatesTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/ProfilesTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/DocumentLifecycleTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/api/types.ts`
- OBSERVED: `web-app/src/lib/incidents/`
- OBSERVED: `web-app/src/lib/views/incidents/`
- OBSERVED: `web-app/src/main/resources/`
- OBSERVED: `web-e2e/tests/incidents.spec.js`
- OBSERVED: `web-e2e/tests/helpers/incidents.js`
- OBSERVED: `doc/development/screenshot-critique.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-01
- Overlaps with: PLAN-04 in `ConfigurationAdminTest` alone: PLAN-04 changes its test of `content-language`; this plan touches the test of the expired
  repositories only, and only when a new state needs it. The two may run at the same time.
- Overlaps with: PLAN-06 (the address of an incident) and PLAN-10 (the repositories of the mock), which follow it.
- Adjacent to: the saves of the administration views with `baseStatus`, `HEAD_NOT_APPLIED` and `OVERTAKEN`: PLAN-07 to PLAN-09.

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-03-incidents-follow-the-contract.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
