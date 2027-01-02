# PLAN-09: The application opens its repositories for writing

epic: mock-becomes-the-server
workstream: WS-02

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The application clones and fetches its repositories and can write nothing: it knows no signing key, no anchor and no person directory. Step 4 is the first that saves. This plan opens every configured repository with the library's writer, brings `git-directory` into the build, and gives the test server and the integration stack real repositories. It answers no new request.

## Deliverables

1. **The dependencies.** `git-directory` and, with it, `git-forms`, `snakeyaml-engine` and `dev.harrel:json-schema` enter the build in the version of the other libraries. The native image starts with them.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-quarkus
   - Persona: implementer
2. **The settings.** The service-level settings `audit-notary.signing.key-ref`, `audit-notary.signing.allowed-signers`, `audit-notary.anchor.signed-key-ref` and `audit-notary.anchor.signed-allowed-signers`, and the sections `save`, `drafts`, `anchor` and `directory` of `audit-notary.yaml` as far as the writer and the person directory need them, with the defaults of `configuration.adoc`. The start and `--validate-config` refuse what the rules refuse, with the place and the code. A missing signing key refuses the start. No message names a key's content.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus, pm-dev-java:java-security
   - Persona: implementer
3. **The writer.** `RepositoryService` holds one `StoreWriter` per entry the library's registry needs for the placement map, in place of its own clone and fetch. What a user sees stays: a repository without a clone is absent, a failed fetch marks it down and keeps it readable, `degraded` and the readiness check answer as before, and a repository that could not be opened is tried again. The writers are closed at the shutdown.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus
   - Persona: implementer
4. **Real repositories in the test server and the stack.** The test server creates the bare repositories of its configuration at the start, with a first commit signed by a test key, and restores them on a reset. The test keys are created at the start or lie in the test server, never in `audit-notary`. The integration stack gets its keys and the allowed signers; one integration test proves in the native image that the application opened every repository with its key.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:junit-integration
   - Persona: implementer
5. **The pages.** `configuration.adoc`, _State of the Bootstrap_, `architecture-and-modules.adoc`, `testing.adoc`, `deployment.adoc` where it lists the secrets, and the READMEs. `configuration.adoc`, _The Rail_, says that the groups `work` and `documents` always exist; no rule enforces it, and the page states instead what the application does without them (`landings/PLAN-03.md`, L3-1).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency beyond the four of deliverable 1, which the owner approved on 2026-12-29. `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the owner. A failed read is `unknown`, never `0`, and blocks the merge.
- After the merge both results of `e2e-sweeps.yml` and the job `integration-tests / test` are read at the merge commit and named in the landing message.
- ADR-0004: `security/SessionStore`, `LoginTransactions`, `LoginService`, `web/RequestGate`, `web/Cookies` and `web/AuthResource` get no new capability.
- Nothing for tests goes into the module `audit-notary`: no profile, no switch, no route. The application reads the time from the injected `Clock` only.
- Every Git operation goes through the libraries (AUN-GEN-4).
- The catalogs and the person directory are not attached: the library refuses catalogs at a path, and the owner's answer to that is open. `Catalogs` stays out of this plan, and no page says that the catalogs are read.
- The reset of the test server stays below 300 ms at the median, measured as PLAN-01 did (192.7 ms).
- **Size:** about 60 files, by an estimate. Above 100: deliverables 1 and 2 first, 3 to 5 after them.

## Owner's Choices

1. `git-directory`, `git-forms`, `snakeyaml-engine` and `dev.harrel:json-schema` enter the build (2026-12-29).
2. The test server is a module of its own, and error states come from real causes (2026-12-27).

## Done when

- The application refuses the start without a signing key and with an unreadable one, each with a test, and the message names the setting and no content.
- A test of the application saves one commit through the writer it opened, and the commit in the remote carries a signature the allowed signers accept.
- With the remote taken away, the application starts from its clones, reports `degraded` and recovers when the remote is back, each with a test.
- The native image of `integration-tests` starts with the four dependencies, and every configured repository is present.
- A reset of the test server restores a changed repository, and the landing message names its median duration.
- Both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `RepositoryService` calls `cloneIfMissing` and `fetch` of the library itself and opens no `StoreWriter`; its Javadoc leaves signing, anchoring and saving to a later step, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01
- OBSERVED: no setting of `audit-notary` names a signing key, and `configuration.adoc`, _State of the Bootstrap_, says that the rules of `anchor`, `directory` and the signing keys are not applied, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01
- OBSERVED: the build holds `git-core`, `git-store` and, for tests, `git-testing`, and not `git-directory`, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01
- OBSERVED: `StoreWriter.open` needs `signing.key` and the selected providers, and `StoreProviders` always selects a person directory, `git` by default, which only `git-directory` provides; an unconfigured one answers `UNAVAILABLE`, read at `85bbeecb` of `git-document-repository`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01; library at 85bbeecb
- OBSERVED: `Catalogs.attach` and `GitPersonDirectory.attach` refuse a writer whose alias has a path, read at `85bbeecb`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01; library at 85bbeecb
- OBSERVED: the remotes of the test server do not exist, so it never fetches (`test-server/config/audit-notary.yaml`, head comment), and `integration-tests/scripts/seed-remotes.sh` creates those of the stack with unsigned commits, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01
- HYPOTHESIS: the placement map becomes entries of the library's registry whose alias is a logical name and whose path is the entry's (GDR-STORE-30). When one clone cannot serve several entries of one repository, the run reports it before it builds on another form.
  - verdict: unverifiable | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: GDR-STORE-30 describes the logical alias; one clone for several entries is not tried
- HYPOTHESIS: `git-directory` and `git-forms` run in the native image without a configuration of their own; what they need is added and named in the landing message.
  - verdict: unverifiable | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: no native image has been built with git-directory yet

## Expected Surface

- OBSERVED: `pom.xml`
- OBSERVED: `audit-notary/pom.xml`
- OBSERVED: `audit-notary/src/`
- OBSERVED: `audit-notary/README.adoc`
- OBSERVED: `test-server/pom.xml`
- OBSERVED: `test-server/src/`
- OBSERVED: `test-server/config/`
- OBSERVED: `test-server/README.adoc`
- OBSERVED: `integration-tests/scripts/`
- OBSERVED: `integration-tests/src/`
- OBSERVED: `integration-tests/README.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/concepts/deployment.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-03
- Overlaps with: PLAN-22 of `configurable-content-implementation` in `configuration.adoc` and `deployment.adoc`, other sections.
- Adjacent to: PLAN-08, which changes no file of this plan.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-09-repositories-open-for-writing.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
