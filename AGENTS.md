# AGENTS.md

Guidance for AI coding agents working in this repository. `CLAUDE.md` imports this file and adds the
Claude Code specifics.

## Project

Audit Notary is the server application in which a development organisation maintains its OWASP SAMM assessments, threat
models, incident response reports and ISMS documents as versioned documents on its Git server. It is built on the
libraries of `cuioss/git-document-repository` and on Token Sheriff, runs as a Quarkus native application on Java 25,
and has a web app and an MCP server.

**Current state:** bootstrap. The documentation index is [`doc/README.adoc`](doc/README.adoc): concepts in
`doc/concepts/`, decisions in `doc/adr/`, the use cases in `doc/UseCases.adoc` with one module per area in
`doc/use-cases/` (prefix `UC`, the backlog and its order), and the specification in `doc/specification/`, which states
the requirements (prefix `AUN`) together with their design. Read the concepts before changing the architecture. The modules of the root
POM (`de.cuioss.notary.audit:audit-notary-parent`) are added as they are built; the planned modules, their order and the ones built so
far are in `doc/specification/architecture-and-modules.adoc`, and each module has a `README.adoc`. The specification
describes the full design: a check or CI job it names may not exist yet.

Plan before changing the module structure or adding a module: the order and the decisions are in
`doc/specification/architecture-and-modules.adoc` and `doc/adr/`, and the open questions are at the end of each concept.

Every statement about an external product, standard or law cites the source it was checked against; do not add
unverified statements. The rule holds for code comments as well: a comment that explains why code works around or relies
on the behavior of an external product cites the documentation it was checked against (URL or section) or drops the
claim. The documentation links into the library documentation only to its concepts and specifications, by absolute
address.

## Naming

*Audit Notary* in prose and headings, `audit-notary` in every identifier, `de.cuioss.notary.audit` for the Maven group
and the Java packages, `Audit-Notary` for the repository, `AUDIT_NOTARY_` for environment variables, `AUN` for
requirement identifiers. The reasoning is in
[`doc/concepts/brand.adoc`](doc/concepts/brand.adoc). The earlier names `CISOs-Friend` and `TrailHand` appear only there.
The names of the kinds of content (module, document category, document type, module setting and the others) are the one
set in [`doc/concepts/terms.adoc`](doc/concepts/terms.adoc); use them and none of the words it lists as retired. The
one exception is a word that is the library's own or the wire's own: *kind* stays where it is the library's term, the
file name `kinds.yaml` or the JSON key `kind` of the REST API, as `terms.adoc` states.

## Build

```bash
./mvnw clean verify                       # build and test everything
./mvnw test -Dtest=ClassName              # one test class
./mvnw test -Dtest=ClassName#methodName   # one test method

# Pre-commit auto-fix: license headers and every configured OpenRewrite recipe (modernisation, not only
# formatting). Review every resulting diff and commit it.
./mvnw -Ppre-commit clean verify
```

The pre-commit run is the quality gate. OpenRewrite runs after compilation, so a run that rewrote sources did not
compile or test them: run `./mvnw verify` again before committing the rewrites.

The modules, the full set of commands and the CI workflows are in
[`doc/development/README.adoc`](doc/development/README.adoc).

The accessibility and theming sweeps are a target of their own (`./mvnw verify -Pe2e-sweeps -pl web-e2e -am`, or
`npm run test:sweeps` in `web-e2e`), not part of the default end-to-end run and not part of any pull-request check. CI
runs them and the default end-to-end target after a merge on `main` that changes the web code, the application or the
test server
(`.github/workflows/e2e-sweeps.yml`), each in its own job: neither gates, a finding of the sweeps turns the run red, and
a failure of the default target leaves it green. So each job's result file is read, never the colour of the run: the
latest failures of both targets are handled by the project skill `/e2e-sweep-findings`, a release is made only when
both results say `passed` and the native integration tests passed (the release runbook checks both), and a `/land-spec`
run reads both end-to-end results at its merge commit.

The native integration tests (`./mvnw verify -Pintegration-tests -pl integration-tests -am`) run in the merge queue and
on `main` (`.github/workflows/integration-tests.yml`), on no pull request, and their check is not required: a failure
holds no merge back. So the job `integration-tests / test` is read, never the colour of the run, which is green when a
change of documents skipped the tests: a `/land-spec` run reads it at its merge commit, and a release is made only when
the newest run that ran the tests says `success` there and nothing but documents, or the version bump of a release that
failed, changed after its commit.

Always build and test through Maven and JUnit; do not call `javac` directly and do not add ad-hoc debug or
verification classes outside JUnit. The target is Java 25; CI builds on Java 25 and 27
(`maven-build.java-versions` in `.github/project.yml`).

## Conventions

- **Never add a dependency without the owner's approval.**
- **Login and session belong to Token Sheriff.** Every change to login, session, logout, CSRF, the session view,
  step-up or the local MCP gateway's login assumes that Token Sheriff's epic `client-framework-aspects` is
  implemented ([ADR-0004](doc/adr/0004-Login_and_session_are_designed_against_Token_Sheriffs_planned_session_layer.adoc)).
  Do not give `security/SessionStore`, `LoginTransactions`, `LoginService`, `web/RequestGate`, `web/Cookies` or
  `web/AuthResource` new capabilities; design against the planned modules. What cannot wait stays minimal, is marked
  "to be replaced by Token Sheriff `<module>` / `<requirement>`", and is shaped like the planned API.
- Documentation is AsciiDoc, except the root `README.md`, which is Markdown so that the mascot sits beside the badges on
  GitHub (owner's decision); Javadoc on every public type and method.
- **Documentation work loads the documentation skills first.** A change to `README.md`, to `doc/` or to a module
  `README.adoc` loads the plan-marshall skills `pm-documents:ref-documentation` (content quality, tone, organisation),
  `pm-documents:ref-asciidoc` (format, validation, link check) and `pm-documents:ref-narrative-styles` (the voice for
  the kind of page). Functional pages say what the application does; the technology goes to
  [`doc/concepts/application-architecture.adoc`](doc/concepts/application-architecture.adoc), section _Technology at a
  Glance_.
- **The documents carry no history:** a concept, a specification, a use case, an ADR and a README state the current
  design and are updated in place, together with the pages that correspond, with no account of when, by whom or from
  what a rule changed, because git keeps the history; what counts as history, the pages that keep a dated fact and the
  search that finds a violation are in [`doc/development/README.adoc`](doc/development/README.adoc), section _No History
  in the Documents_.
- The license is FSL-1.1-ALv2 (`LICENSE.md`, owner's decision); the Maven Wrapper and the mascot illustrations keep
  their own Apache-2.0 terms. Every source file carries the license header of `src/license/header.txt`;
  `-Ppre-commit` maintains it for Java sources (the root pom overrides the Apache-2.0 header of the parent pom), and
  the shell scripts carry the same text by hand. `inceptionYear` in the root pom must stay set, otherwise every run
  restamps all headers.
- Every `/api/v1` request is a row of [`doc/specification/rest-api.adoc`](doc/specification/rest-api.adoc), marked
  `SPECIFIED` or `PROVISIONAL`; add the row before the screen or the mock that uses the request, and its row in
  `test-server/src/main/resources/answers.txt`, which says who answers it in the test server.
- **Nothing for tests goes into the module `audit-notary`:** no profile, no switch and no route. The end-to-end suite
  runs against `test-server`, the application with a test login, a clock that stands still and the scripted answers of `web-mock`
  ([ADR-0003](doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc)); a seam it needs in the application is
  one production uses as well. The application reads the time from the injected `Clock` only.
- The visual design of the web app is [`doc/concepts/visual-design.adoc`](doc/concepts/visual-design.adoc): read it
  before changing a token, a component or a view.
- The conventions for code (null safety, logging, results instead of exceptions, tests) are those of the libraries;
  see `doc/specification/architecture-and-modules.adoc` and `doc/specification/testing.adoc`.

## Git Workflow

`main` is protected: direct pushes are never allowed.

1. Create a branch with a CI-recognised prefix: `git checkout -b feature/<name>` (or `fix/`, `chore/`).
2. Commit, then `git push -u origin <branch>`.
3. Open the PR: `gh pr create --repo cuioss/Audit-Notary --head <branch> --base main --title "<title>" --body "<body>"`.
   Add the label `skip-bot-review` only when the review bots are not wanted.
4. Wait for the checks: `gh pr checks --watch`.
5. Handle every review comment: fetch with `gh api repos/cuioss/Audit-Notary/pulls/<n>/comments`.
   - Clearly valid and fixable: fix, commit, push, reply with the fix, resolve.
   - Disagree or out of scope: reply with the reason, resolve.
   - Not 100% sure: ask the user first.
   - Every comment gets a reply and is resolved.
6. Do not enable auto-merge by hand. Do not merge unless the user says so. The exception is a plan-marshall run
   (`final_merge_without_asking` is `true` in `.plan/marshal.json`, the owner's decision) and a `/land-spec` run, which
   the user starts to implement one staged orchestrator spec (`.claude/skills/land-spec/SKILL.md`): it hands the pull request to
   the merge queue once the checks pass and the required reviewer (`coderabbit`) has reviewed. The plan hands the pull
   request over only when `coderabbit` has reviewed the pull request at least once, read at the provider, and no review
   thread is unresolved; when it has not (its rate limit, for example), the plan stops and reports, and the operator
   merges or waits. A review of an earlier head counts: the plan does not wait for a re-review of a changed head
   (`re_review_on_branch_cleanup` is `false` in `.plan/marshal.json`). A pull request that changes `release.current-version` in `.github/project.yml` is a Maven Central release
   (see _Releases_) and goes through the runbook only, never through this exception.
7. Afterwards: `git checkout main && git pull`.

## Releases

The credentials and the release background are in [`doc/development/releasing.adoc`](doc/development/releasing.adoc);
the rules below stay binding here.

Merging a change of `release.current-version` in `.github/project.yml` **is** a Maven Central release: the
central version-changed guard of `reusable-maven-release.yml` publishes whenever the value differs from the
merge commit's first parent and no tag exists. Maven Central releases cannot be withdrawn.

- Never change `release.current-version` or `release.next-version` in an ordinary PR.
- Never dispatch the Release workflow outside the runbook: `workflow_dispatch` publishes unconditionally.
- Releases go through the runbook `.claude/skills/release/SKILL.md`. The first release (`0.1.0`) is a
  deliberate dispatch from `main`, only once there is something to release.
- Do not rewrite the `cuioss/cui-java-module-template` literal in `.github/workflows/release.yml`; it only
  excludes the template repository itself.
- `maven-build.enable-snapshot-deploy` is `true`: every push to `main` deploys the SNAPSHOT modules to the
  Sonatype snapshot repository. That is not a release.
- There is no Maven site and no GitHub Pages (`pages.deploy-at-release: false`); do not add either back
  without the owner's decision.
- Ask the owner before touching `.github/project.yml`.
- Any PR that touches `.github/project.yml` starts the Release workflow on merge. The guard must skip it:
  check the run afterwards.

## Temporary Files

Use `.plan/temp/` for all temporary and generated files.
