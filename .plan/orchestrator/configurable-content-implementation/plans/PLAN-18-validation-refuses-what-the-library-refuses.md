# PLAN-18: The validation refuses the repositories the library refuses, and the slow test of the persons view is cheap

epic: configurable-content-implementation
workstream: WS-02

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The library `git-document-repository` refuses more lists of repositories since its #236: two entries of one repository, and the alias `catalogs`. Our validation accepts both, so `--validate-config` answers 0 and the
application then ends at its start with an exception. An administrator has to see a violation with a place instead. The second part is separate and small: one web test needs 9 to 13 of its 15 seconds
and ends full builds on a loaded machine.

## Deliverables

1. **The refusals of the library are violations.** `--validate-config` and the start report, at the entry of `repositories` and with a code of the register: two entries that name one repository, compared as the library compares
   them (`StoreRepository.physical()`, on the remote as `RepositoryService.libraryRemote` hands it over), at the `remote` of the later one, as `DUPLICATE_REMOTE`; the alias `catalogs`, as `RESERVED_ALIAS`; `https` remotes of more than
   one origin, at the first `remote` of another origin, as `REMOTE_ORIGIN`; a remote the library cannot read, as `PATTERN`. A refusal of the library that none of these rules foresees is a violation at `/repositories` too, and no
   exception at the start. No violation names a remote or a credential.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The tests.** A case per rule with its pointer and code, two spellings of one remote among them (a trailing `.git`, the case of the host, `file:` relative and absolute). One test hands every list of repositories the test
   configurations hold to `RepositoryService.create` and expects the answer of the validation.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: module-tester
3. **The pages.** The codes in `rest-api.adoc`, _The Codes of a Violation_: rows for `DUPLICATE_REMOTE` (`detail.with`: the pointer of the first) and `REMOTE_ORIGIN`, and `catalogs` in the row `RESERVED_ALIAS`. `configuration.adoc`, _Validation_,
   names the rules, and that the lists of a module file (parts, catalogs, labels) are complete, which the server checks already and the page does not say.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
4. **The slow test.** `persons.test.ts`, "takes at most 100 persons at once", still shows that the 100th row closes the act of adding and says why, at a fraction of the time. The run measures first where the time goes. When the view itself draws
   every row again for each new one, the view is made cheaper, with the same look and behaviour; otherwise the test is. `testTimeout` is not raised, and the limit of 100 stays covered.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- PLAN-03 (#247) may run beside this plan. It changes other sections of `rest-api.adoc` and no other file of this plan. This plan changes no message file and no fixture of the mock.
- A statement about the library cites its requirement by absolute address, read at the library's `main`, not from this spec.
- A local build can hold an older snapshot of the library in `~/.m2`. The run checks that it builds against a snapshot with `StoreRepository.physical()`.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 12 files.

## Owner's Choices

1. The two gaps are closed by a plan of their own, and the slow test is part of it (2026-12-25).
2. The texts of the new codes in the web app come with PLAN-07, which gives every code a text.
3. The alias `configuration`, which the row `RESERVED_ALIAS` names as well, is not part of this plan: it goes with the configuration area (ADR-0008, part 2).

## Done when

- Two entries with one remote, the alias `catalogs` and two `https` origins are each refused by `--validate-config` with exit code 1, a pointer and a code; each is accepted at `f780bfa9`.
- No configuration the validation accepts makes `RepositoryService.create` answer without a value in the tests.
- The configurations of the tests and of the integration tests are accepted without a change, or the change is explained in the landing message.
- The slow test takes less than 3 seconds in a run of its file alone; the landing message names the time before and after on the same machine.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `PolicyReader.repository` checks the pattern and the uniqueness of the alias and the scheme of the remote, and compares no remotes, read at `f780bfa9`.
- OBSERVED: `RepositoryService.create` answers "the https remotes must share one origin" for two origins, and `RepositoryLifecycle.repositoryService` turns every refusal into an `IllegalStateException`, read at `f780bfa9`.
- OBSERVED: `RepositoryRegistry.of` refuses the alias `catalogs` and an entry that overlaps an earlier one of the same repository, and `StoreRepository.physical()` is public (GDR-STORE-28, GDR-STORE-30), read at the library's `3bba92e`.
- OBSERVED: `RESERVED_ALIAS` is a row of the register and no value of `ViolationCode`; `DUPLICATE_REMOTE` and `REMOTE_ORIGIN` are neither, read at `f780bfa9`.
- OBSERVED: `web-app/vite.config.ts` sets `testTimeout` to 15 seconds and says that a test above half of it is to be made cheap, read at `f780bfa9`.
- HYPOTHESIS: `config` can use `StoreRepository.physical()` without a cycle between the packages `config` and `service`; confirm before the edit where `libraryRemote` belongs.

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/service/`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/service/`
- OBSERVED: `web-app/src/lib/views/directory/persons.test.ts`
- HYPOTHESIS: `web-app/src/lib/views/directory/PersonsView.svelte` (only when the view draws too much)
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/configuration.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-03 and PLAN-05 in `rest-api.adoc`, in other sections.
- Adjacent to: the placement map (PLAN-10 in the mock, part 2 of ADR-0008 on the server), which brings the rule on overlapping paths.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-18-validation-refuses-what-the-library-refuses.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
