# PLAN-10: The leftovers of the first steps, and the Git credential

epic: mock-becomes-the-server
workstream: WS-03

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The last plan of the epic. It settles every open item of PLAN-01 to PLAN-09 that waits for no later step: the application reaches a Git server that asks for a credential, the test server gets the movable clock its target names and loses its last known defects, and the release and landing skills state what the runs have taught. The steps 4 to 13 that are not built are not part of it; they go to the epic `configurable-content-implementation`.

## Deliverables

1. **The Git credential (AUN-AUTH-5, AUN-CONF-3).** The service-level setting `audit-notary.git.credential-ref` takes the place of `NoGitCredential` and is the credential of every fetch and push. The reference is `file:<path>`; the file holds one line, `<user name>:<token>`, so that the application assumes nothing about the kind of Git server. The setting is required when a remote is `https` and not asked for when every remote is `file:`. The start refuses a missing setting, another form of reference, a file that cannot be read and a content of another form; `--validate-config` checks the setting and does not read the file, as with the signing keys. `credential-ref` of a repository goes: the entry of `RepositorySettings` is removed, and a configuration that still has it is refused with its place, because the specification lets no repository name a credential of its own. No message, log line or `toString` holds the user name or the token. The one class that may name JGit by the architecture test is the new one.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:java-security, pm-dev-java:junit-core, pm-dev-java:java-quarkus
   - Persona: implementer
2. **The test server.**
   - The clock can be moved: a control route below `/mock/` sets the instant, and a switch of the scenario puts it back to 2026-11-26T10:00:00Z. The application takes the same injected `Clock`. Without a call nothing changes.
   - A status event of the application's timer no longer replaces a status a scenario scripts: an open stream shows the scripted `status` until the scenario changes.
   - `test-server/start.sh` ends when its output is closed after the readiness line, as `| head -1` does, and leaves neither a lock nor a server nobody asked for.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **The end-to-end waits.** In `web-e2e/tests/threat-models.spec.js` every first wait after a full load takes `FULL_LOAD_TIMEOUT`, by the rule in `web-e2e/README.adoc`, _Budgets_; line 1060 with its `page.goto` is the known case.
   - Skills: pm-dev-frontend:javascript
   - Persona: module-tester
4. **The skills and the workflow.**
   - `/release`, Step 0: a dispatch that repairs a failed version-bump release passes when the only change after the last run of the native integration tests is that version bump; every other change of `.github/project.yml` still stops it.
   - `/land-spec`: the worktree stays untouched while a build of it is queued; a plan that brings a library or a dependency into the application runs `-Ppre-commit` and the native image before its tests and pages are finished; the end-to-end gate at the final head may be a manual dispatch of `e2e-sweeps.yml` on the branch; `infrastructure_error` can also be a failed unit test of an earlier module, so the log of Maven is read.
   - The head comment of `e2e-sweeps.yml` names both readers of its results, a release and a landing, and the same cause of `infrastructure_error`.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter
5. **The pages.** `configuration.adoc` with _State of the Bootstrap_, `authentication.adoc`, `deployment.adoc`, the README of `audit-notary` and that of `test-server`, and `testing.adoc` for the clock. In ADR-0008, _Context_, the sentence that the application enforces rights per repository says what is so: the library does, and the application filters by content element.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No new dependency. `.github/project.yml` is not touched, and nothing is released.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- A statement about an external product cites its source.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the owner. A failed read is `unknown`, never `0`, and blocks the merge.
- After the merge both results of `e2e-sweeps.yml` and the job `integration-tests / test` are read at the merge commit and named in the landing message.
- ADR-0004: `security/SessionStore`, `LoginTransactions`, `LoginService`, `web/RequestGate`, `web/Cookies` and `web/AuthResource` get no new capability. A session that ends because the clock was moved past its limit is right.
- Nothing for tests goes into the module `audit-notary`: no profile, no switch, no route. The second point of deliverable 2 is solved in `test-server`.
- No rule of a skill is weakened beyond what deliverable 4 says.
- `RegistryEntries` and the placement of the catalogs and the persons stay as they are: the owner's answer on the path is open.
- **Size:** about 45 files, by an estimate.

## Owner's Choices

1. One final plan within this epic settles what is open (2027-01-02).
2. The technical user has one credential for every repository (`authentication.adoc`, AUN-AUTH-5).

## Done when

- With an `https` remote and without the setting, the start and `--validate-config` refuse with the name of the setting; with `file:` remotes only, neither asks for it. Each has a test.
- An unreadable file and a content without a user name or a token refuse the start, each with a test that the message holds no content.
- The credential reaches a fetch and a push: a test lets a remote ask for it, or, when no such remote can be built without a new dependency, a test shows that the store is opened with it and the landing message says that the transport is not proven.
- A `credential-ref` in an entry of `repositories` is refused with its place.
- A test moves the clock of the test server, reads the new instant through the application and finds the first one again after a switch of the scenario.
- A test shows that a changed status of the application does not reach a stream whose scenario scripts the status.
- `start.sh … | head -1` returns, and no lock is left.
- The block of `/release`, Step 0, is run by hand on the two cases of deliverable 4, and the landing message names both outcomes.
- Both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `RepositoryService.create` opens every repository with `NoGitCredential`, and nothing but the validation reads `RepositorySettings.credentialRef`, read at `619e1ace`.
  - verdict: corroborated | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while the plan was written, 2027-01-02
- OBSERVED: `PolicyReader.repository` reads `credential-ref` per repository and requires it for an `https` remote, while `configuration.adoc` says that no repository names a credential of its own, read at `619e1ace`.
  - verdict: corroborated | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while the plan was written, 2027-01-02
- OBSERVED: `TechnicalUser` of `git-store` takes a `CredentialsProvider` of JGit for every fetch and push, and a remote with user information in its address is refused (GDR-CORE-2), read at `7dded25e` of `git-document-repository`.
  - verdict: corroborated | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while the plan was written, 2027-01-02
- OBSERVED: `Surroundings.clock` answers `Clock.fixed`, and no route moves it, read at `619e1ace`.
  - verdict: corroborated | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while the plan was written, 2027-01-02
- OBSERVED: `EventStream.tick` of the application broadcasts a changed status to every stream, and `LiveStreams.publish` writes the scripted events into the same responses, read at `619e1ace`.
  - verdict: corroborated | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while the plan was written, 2027-01-02
- OBSERVED: `threat-models.spec.js` waits with the default after `page.goto` in the test at line 1060, read at `619e1ace`.
  - verdict: corroborated | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while the plan was written, 2027-01-02
- HYPOTHESIS: the status a scenario scripts was overwritten by the timer in a run; it is suspected from the code and not seen. When a test cannot bring it about, the run says so and changes nothing there.
  - verdict: unverifiable | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: follows from the code; not seen in a run
- HYPOTHESIS: `start.sh` still hangs with a closed output; the landing of PLAN-06 names it, and the orchestrator has not repeated it.
  - verdict: unverifiable | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: named by the landing of PLAN-06; not repeated
- HYPOTHESIS: a remote that asks for a credential can be built in a test with the JDK and what the build has already, as `CredentialEndToEndTest` of `git-core` does.
  - verdict: unverifiable | checked_at: 0626d833872bdf48002cb4b455fc9b972a1e1bab | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: CredentialEndToEndTest of git-core exists; not tried in this build

## Expected Surface

- OBSERVED: `audit-notary/src/`
- OBSERVED: `audit-notary/README.adoc`
- OBSERVED: `test-server/src/`
- OBSERVED: `test-server/start.sh`
- OBSERVED: `test-server/README.adoc`
- OBSERVED: `integration-tests/src/`
- OBSERVED: `integration-tests/scripts/`
- OBSERVED: `web-e2e/tests/threat-models.spec.js`
- OBSERVED: `.claude/skills/release/SKILL.md`
- OBSERVED: `.claude/skills/land-spec/`
- OBSERVED: `.github/workflows/e2e-sweeps.yml`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/authentication.adoc`
- OBSERVED: `doc/specification/deployment.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-09
- Overlaps with: nothing in flight.
- The epic closes when this plan has landed and is analyzed.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-10-leftovers-of-the-first-steps.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
