# PLAN-18: Repository topology — Audit Notary adopts the libraries' split into `persons` and `content`; where the configuration, the catalogs and the documents live — ADR and requirements

epic: ui-extensibility
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-18-repository-topology.md` and is queued as one row file, `queue/PLAN-18.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-09, in the spec review of this epic, decision (o)): "The goal (other repo) is to split a usual
runtime up to 2 repos. One for Persons and organisations (Directory) and the other one for all the other stuff. Reason
being DSGVO / Data-Privacy. Therefore all Non Person data must live in the main / content repo. Each other catalog."

The libraries decided this topology in `libraries-iteration-2` (owner: "I would prefer 2 repos per installation ...
simplify maintenance"): two repositories by default, `content` (configuration, catalogs, documents) and `persons`
(person entries, inbox), the latter rotated so that erased personal data leaves its history; a registry of several
repositories stays as an escape hatch for confidentiality and retention at the Git level; catalogs live in `content`
(its PLAN-18, D11). Audit Notary has not adopted it: at `790da05` it has a `configuration` repository (ADR-0006), a
`directory` repository that holds the persons and the catalogs of services, systems and external parties (AUN-DIR-4),
and one repository per category (the read rights are per category repository).

This plan decides, DOCUMENTS ONLY, how Audit Notary maps onto the libraries' topology, so that the concepts that follow
(PLAN-02 choices and catalogs, PLAN-03 configurable content) write against the target and not against today's layout.
Building it — migrating repositories, rights and the mock — is a separate epic the orchestrator stages after this plan
has landed and the owner has reviewed it.

## Deliverables

1. **The ADR** (`doc/adr/`, the next free number after PLAN-15's): *Audit Notary keeps an installation's data in
   `persons` and `content`*.
   - **The decision as the owner gave it:** personal data in `persons` (the person entries, their memberships, the tags
     set on a person, the inbox); everything else in `content`: the configuration (PLAN-15's *structure*), every
     catalog (teams, roles, services, systems, external parties, tag catalogs, module catalogs — declaration and
     entries), and the documents. The reason is data protection: the erasure of a person rotates `persons` and leaves
     `content`'s audit history intact.
   - **Only personal data outside `content`; references by pseudonym or ULID** (owner, 2026-12-09, after the spec
     review: "Organisation catalogs: confirmed, only DSGVO relvant aspect should land outside. There referencing is
     done using th epseudonyms / ULIDs"). The organisation catalogs (teams, roles, external parties, …) are not
     personal data and live in `content`. Nothing in `content` names a person: it refers to a person by pseudonym
     (`p-…`, `doc/specification/data-protection.adoc`: "A field that names a person must store a pseudonym") and to a
     document by its ULID. The ADR states the test for what goes to `persons` (the GDPR's personal data, cited from
     the page it was read at) and checks each item the plan places against it — the memberships, the tags set on a
     person, the inbox, and the record of erasures (`erasures.yaml`, which holds a pseudonym and a date, never the
     person), naming the place of each with its reason.
   - **What follows for Audit Notary**, each stated with what it replaces:
     - the `configuration` repository (ADR-0006) becomes the configuration area of `content` — its path, and that
       AUN-CONF-4's verification and validation and AUN-CONF-5's writers apply to that path only. ADR-0006 is a record
       and is not reworded; this ADR amends it and says so (together with PLAN-15's amendment, the second writer);
     - the `directory` repository becomes `persons` for the person entries; its catalogs move to `content`
       (AUN-DIR-4);
     - the category repositories: kept through the libraries' registry (the escape hatch), or merged into `content` with
       the read rights by path — the plan reads both against today's rights model (a lens is shown only to a user who
       may read its category's repository) and AUN-GEN-3, and puts the choice to the owner through the question tool
       with a recommendation; SAMM's repositories per scope and the incident repositories per year are named as the
       hard cases;
     - the rights: what *read a category's repository* becomes under the chosen answer, and which right writes the
       configuration area and which the catalogs.
   - **Alternatives considered:** today's layout kept (rejected by the owner's goal); the configuration kept as a third
     repository beside `persons` and `content` (rejected in the spec review: the configuration is not personal data).
   - **Migration of an existing installation:** stated as a step of the later implementation epic (what moves, in which
     order, signed by the application), not designed in detail here.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The requirements and the pages that name the old places**, rewritten to the target and marked as not yet built
   where the code still follows the old layout: `doc/specification/configuration.adoc` (where the configuration
   lives), `doc/specification/directory.adoc` (AUN-DIR-4: the catalogs in `content`; the persons in `persons`),
   `doc/specification/architecture-and-modules.adoc` (the repositories an installation needs),
   `doc/concepts/application-architecture.adoc` (the overview), `doc/specification/data-protection.adoc` (the erasure
   and the rotation, cited from the libraries). A page left for PLAN-02 or PLAN-03 because that plan rewrites it anyway
   is listed by name.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **The implementation order:** a closing section of the ADR listing the plans of the later epic (mock first, then
   the server's repository handling, then the rights), each under 100 files. The plan proposes; the orchestrator
   stages.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no message file, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`).
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions: (i), (m) and the spec review's (o) of
  2026-12-09). The terms are PLAN-15's as merged. A question no decision settles goes to the owner through the
  question tool, and the ADR records the answer.
- Every statement about the libraries cites the page it was read at, linked by absolute address into
  `cuioss/git-document-repository`'s concepts and specifications (`AGENTS.md`); the libraries' topology decision is
  read from their merged ADR when it exists, otherwise from `libraries-iteration-2`'s PLAN-18 spec, and the plan says
  which it read.
- **Login and session belong to Token Sheriff** (`AGENTS.md`, ADR-0004): the ADR places no session or login state.
- At most 100 files in the pull request (the plan changes about 8). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- The ADR states the split as the owner gave it, the test for personal data and the rule that `content` refers to a
  person only by pseudonym and to a document by ULID, what becomes of the `configuration` and `directory` repositories and
  of the category repositories (with the owner's answer), the rights, both rejected alternatives, the migration as a
  step of the later epic, and the implementation order.
- `configuration.adoc`, AUN-DIR-4 and the other pages of deliverable 2 name `persons` and `content` as the target, each
  marking what is not built yet; the pages left to PLAN-02 or PLAN-03 are listed by name.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: libraries-iteration-2 decided "two repositories by default, `content` (configuration, catalogs,
  documents) and `persons` (person entries, inbox), the latter rotated to remove erased data from history; the
  registry of several repositories stays as an escape hatch for Git-level confidentiality and retention; catalogs in
  `content`" (`git-document-repository` `.plan/orchestrator/libraries-iteration-2/epic.md` § Decisions, read at
  `0f7c7f8` on 2026-12-09); its PLAN-18 D11: "Catalogs live in `content`, not in `persons`".
- OBSERVED: AUN-DIR-4 places the catalogs of services, systems and external parties "all in the `directory`
  repository" (`doc/specification/directory.adoc:88-91`, read at `790da05`).
- OBSERVED: ADR-0006 decides that everything but the start settings "lives in a repository of its own,
  `configuration`" (`doc/adr/0006-The_configuration_lives_in_a_configuration_repository_written_by_the_application.adoc`,
  read at `790da05`).
- HYPOTHESIS: the read rights are granted per category repository (PLAN-03 cites "a user who may read its category's
  repository" as the rule of today's lenses). Confirm at outline (verify-at-outline).
- Verify-first clause: the plan re-reads the libraries' topology at its start; if the libraries changed or reversed
  it since `0f7c7f8`, the plan stops and reports to the owner before writing the ADR.

## Expected Surface

- OBSERVED: `doc/adr/`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `doc/concepts/application-architecture.adoc`
- OBSERVED: `doc/README.adoc` [append]

## Dependencies and Sequencing

- Depends on: PLAN-15
- Overlaps with: PLAN-15 (`configuration.adoc`, `architecture-and-modules.adoc`, `application-architecture.adoc`;
  this plan runs right after it and uses its terms).
- Adjacent to: PLAN-02 and PLAN-03 (they run after this plan and write where the catalogs and the configuration live
  against it); the later implementation epic of the topology (staged by the orchestrator after this plan lands).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-18-repository-topology.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
