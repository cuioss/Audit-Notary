# PLAN-18: Repository placement — a map from each content element to a repository and a path, two repositories by default and the administrator decides; rights per content element; one REST-style form for links and addresses — ADR and requirements

epic: ui-extensibility
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-18-repository-topology.md` and is queued as one row file, `queue/PLAN-18.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-09, in the spec review of this epic, decision (o)): "The goal (other repo) is to split a usual
runtime up to 2 repos. One for Persons and organisations (Directory) and the other one for all the other stuff. Reason
being DSGVO / Data-Privacy." Refined by the owner in the third review of the same day (`epic.md` § Decisions (x) to
(z)):

- "Why not make it a standard design, saying for each type, there is a path defined and a repo, identified by the
  name. So, simple Use-Cases can even been implemented by one repo and the admin decides how many repos" (y);
- "It is a user decision: We are not smarter than the user and decide for him" (y, on whether personal data must have
  a repository of its own);
- "if we follow rest principles we can model it like isms/1234/risk/0815, Then it is uniform and expressive" and
  "isms/risk/R-042 is ok if it is complete" (z).

The libraries decided two repositories by default in `libraries-iteration-2` (owner: "I would prefer 2 repos per
installation ... simplify maintenance"): `content` (configuration, catalogs, documents) and `persons` (person entries,
inbox), the latter rotated so that erased personal data leaves its history; a registry of several repositories stays
for confidentiality and retention at the Git level; catalogs live in `content` (its PLAN-18, D11). A document type
names its repository from that registry, and a link is `<alias>:<kind>/<id>`, where the alias is a repository's.
Audit Notary has not adopted any of it: at `790da05` it has a `configuration` repository (ADR-0006), a `directory`
repository with the persons and the catalogs (AUN-DIR-4), and the default cut of AUN-DP-1 (`isms-core`,
`isms-register`, `isms-incidents-<year>`, `samm-assessments`, `threat-models`, `directory`), with the read rights per
repository.

This plan decides, DOCUMENTS ONLY, how Audit Notary places its data: a map the administrator controls, with a default
of two repositories, and a form of links and addresses that does not name a repository. The concepts that follow
(PLAN-02 choices and catalogs, PLAN-03 configurable content) write against it. Building it — the map, the rights, the
links and addresses, the move, the mock — is a separate epic the orchestrator stages after this plan has landed and
the owner has reviewed it.

## Deliverables

1. **The ADR** (`doc/adr/`, the next free number after PLAN-15's): *Audit Notary places its data by a map the
   administrator controls*. It amends ADR-0006 and says so (an accepted ADR is a record and is not reworded).
   - **The placement map** (decision (y)):
     - one entry per content element (each module and each document category, PLAN-15's terms), one for the
       configuration area, one for the organisation catalogs and one for `persons`; a document type may override its
       element's entry (for example the ISMS risks in a stricter repository);
     - each entry names a repository (from the registry: remote, confidentiality class, retention period, AUN-CONF-2)
       and a path inside it; the path defaults to the element's id, and the validation refuses overlapping paths;
     - the map is structure in `audit-notary.yaml`, written complete with its defaults (decision (m), PLAN-15); the
       location of the configuration itself (remote and path) stays a start setting, because the map cannot point to
       itself.
   - **The default and the administrator's choice** (decision (y)):
     - by default two repositories: `persons` for personal data (the person entries, their memberships, the tags set
       on a person, the inbox), rotated on erasure as the libraries decided; and one repository for everything else
       (the configuration area, every catalog, the documents);
     - one repository for everything is the administrator's documented choice. Then there is no rotation (it would
       rewrite the signed history of the documents): an erasure removes the entry from the current state and the old
       versions stay in the history. The configuration page and the erasure dialog say so; the validation accepts it;
     - more repositories are the administrator's choice as well, for a confidentiality or retention boundary at the
       Git level.
   - **What is personal data** (decision (o), confirmed by the owner: "only DSGVO relvant aspect should land outside.
     There referencing is done using th epseudonyms / ULIDs"). The ADR states the test for what is placed with
     `persons` (the GDPR's personal data, cited from the page it was read at) and checks each item against it — the
     memberships, the tags set on a person, the inbox, the record of erasures (`erasures.yaml`, which holds a
     pseudonym and a date, never the person) — naming the place of each with its reason. Nothing outside `persons`
     names a person: it refers to a person by pseudonym (`doc/specification/data-protection.adoc`: "A field that names
     a person must store a pseudonym") and to a document by its id.
   - **Rights per content element** (decision (y)): `rights` grants actions per content element, for the
     configuration area and for the catalogs, enforced by the application (the Git server sees only the technical
     user); a repository keeps only its confidentiality class and retention period. The ADR says plainly that direct
     Git access to a repository sees everything in it, so a real boundary needs a repository of its own. The ADR names
     which right writes the configuration area and which the catalogs.
     **Every reading path filters by content element** (added after the review, owner "yes", 2026-12-09): because
     several elements share one repository and the library enforces rights per repository only, the ADR states that
     the search and its index, the due list, the reports, the MCP server's tools and every listing filter their
     results by the user's rights per content element, and names the requirement that says so for each.
   - **Human signers limited to the configuration path** (decision (x)): a configuration administrator may push commits
     signed with a key listed in `audit-notary.signing.allowed-signers` (decision (m)), only under the configuration
     path. A commit signed with such a key that touches another path stops the application reading that repository at
     the last valid commit, with one `ERROR` naming the commit, as AUN-CONF-4 does for an invalid configuration; an
     administrator repairs it with a revert. This depends on library requirement R6 (allowed signers scoped by path),
     sent on 2026-12-09; the ADR marks it as depending on it.
     **The frozen repository** (added after the review, owner "yes", 2026-12-09): because the repository is shared,
     the stop holds every element placed in it, documents included. The ADR states what happens until the revert —
     proposed: reads serve the last valid commit; every save to an element in that repository is refused with an
     error code of its own (named in `rest-api.adoc`, `PROVISIONAL`) and the page says why; the configuration
     administrators see the stop and the offending commit on the configuration page — and puts the proposal to the
     owner through the question tool if the plan finds a reason to differ.
   - **One form for links and addresses** (decision (z)):
     - `<element>/<type>/<id>`, nested by further `/<type>/<id>` pairs only where a thing lives inside another; the
       first segment is the content element (or `catalogs`, `persons`), resolved through the map; the parser knows no
       types, and the element answers "not found" for a type it does not have;
     - the owner's examples: `isms-register:risk/R-042` → `isms/risk/R-042`;
       `samm-assessments:assessment/<ulid>#sm` → `samm/scope/<scope>/assessment/<ulid>/practice/sm`;
       `team:platform` → `catalogs/team/platform`; a pseudonym `p-…` → `persons/person/p-…`;
     - the id segment of a document is the id its specification gives it — for a SAMM assessment its ULID
       (AUN-SAMM-2), as decided for references (decision (o): "referencing is done using the pseudonyms / ULIDs");
       the review's `organisation-2026-h1` is the mock's fixture id and appears in the ADR only as an illustration, if
       at all (corrected after the review, owner "yes", 2026-12-09);
     - the path is logical: it names what contains what, not where the files lie; an element's id is fixed once
       chosen, because it is part of every link;
     - the web address has the same form (`/samm/scope/shop/assessment/<ulid>`), a version stays a query (`?at=`);
       AUN-WEB-3 and `canonical-addresses.json` follow it in PLAN-03 (the file shrinks to the fixed lenses and the
       generic rule, and the login's return check uses the same parser);
     - it depends on library requirement R7 (this grammar, and logical aliases mapped to a repository and a path,
       several sharing one repository), sent on 2026-12-09; the ADR marks it as depending on it.
   - **A move** (decision (y)): changing the placement of an element that holds documents is performed by the
     application as one operation. Links do not change (they name the element, not the repository); the source keeps
     its history and stays readable; before the move the administrator is told that the old versions stay in the
     source's history, so a stricter access or retention applies only from the move on. Specified here; built as an
     operations use case of the later epic.
   - **What follows for today's places**, each with what it replaces:
     - the `configuration` repository (ADR-0006) becomes the configuration area at the place the map's start setting
       names; AUN-CONF-4's verification and validation and AUN-CONF-5's writers apply to that path;
     - the `directory` repository becomes `persons` for the person entries; its catalogs move to the organisation
       catalogs' entry (AUN-DIR-4);
     - the category repositories become map entries of their content elements; the default puts them all in the
       repository beside `persons`;
     - `isms-incidents-<year>` leaves the default layout (decision (y): the report holds no personal details, so no
       erasure duty forces a yearly repository); the open question of `doc/concepts/data-protection-and-repository-layout.adoc`
       on how one document type addresses a repository per year is closed by the **rollover** below; an organisation
       that wants yearly deletion rolls incidents over each year and deletes the old repository when its retention
       period ends (AUN-DP-4).
   - **The rollover** (added after the review, owner "yes", 2026-12-09: deleting a repository deletes all it holds,
     AUN-DP-4, and a move takes the existing documents along, so neither gives yearly deletion): a map entry may name
     a further repository and path from a date on. New documents of the element are written there; the earlier ones
     stay where they are, stay readable and keep their links (the link names the element, decision (z)). The ADR
     states how a link finds the repository that holds its document (proposed: the application's index records it),
     what the retention list of AUN-DP-4 shows for a rolled-over repository, and whether the rollover can be set to
     repeat yearly. It names the rollover as part of library requirement R7 (an alias mapped to several
     repositories by date) and marks it as depending on it.
   - **Alternatives considered**, each with the owner's reason:
     - today's layout kept (the owner's goal of 2026-12-09);
     - a fixed topology of `persons` and `content` (owner: "the admin decides how many repos");
     - `persons` always a repository of its own (owner: "We are not smarter than the user");
     - the configuration in a repository of its own to keep human writes apart from the documents (owner chose the
       path-scoped signer, decision (x));
     - links that name the repository (a move would break every link, decision (z));
     - a partition variable in a repository name for yearly incident repositories (the rollover serves yearly
       deletion for any element without a variable in a repository's name).
   - **Existing installations:** none exists before the first release (no tag at `790da05`); if one exists when the
     later epic is built, its migration is a step there.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The requirements and the pages that name the old places**, rewritten to the target and marked as not yet built
   where the code still follows the old layout:
   - `doc/specification/configuration.adoc`: the map in AUN-CONF-1; AUN-CONF-2 (a repository's class and retention,
     no rights); AUN-CONF-4 and AUN-CONF-5 (the configuration area's path, the path-scoped human signer);
   - `doc/specification/directory.adoc` AUN-DIR-4: the catalogs at the organisation catalogs' entry, the persons in
     `persons`;
   - `doc/specification/data-protection.adoc`: AUN-DP-1 (the default of two repositories instead of the six-repository
     table, the administrator's choices, erasure without rotation in a shared repository), AUN-DP-2 (references in the
     form of decision (z), marked as depending on R7), AUN-DP-4 (retention per repository, yearly deletion by the
     rollover);
   - `doc/concepts/data-protection-and-repository-layout.adoc` and `doc/concepts/application-architecture.adoc`: the
     overview and the closed open question;
   - `doc/specification/architecture-and-modules.adoc`: the repositories an installation needs.
   A page left for PLAN-02 or PLAN-03 because that plan rewrites it anyway (AUN-WEB-3 and the address form among them,
   PLAN-03's) is listed by name.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **The implementation order:** a closing section of the ADR listing the plans of the later epic, each under 100
   files: the mock first (the map, the default layout, rights per element), then the server's repository handling and
   the rights, then links and addresses (after R7), then the path-scoped signer (after R6), then the move. The plan
   proposes; the orchestrator stages.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no message file, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`).
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions: (i), (m), the spec review's (o) and the third
  review's (x), (y), (z) of 2026-12-09). The terms are PLAN-15's as merged. A question no decision settles goes to the owner through the
  question tool, and the ADR records the answer.
- Every statement about the libraries cites the page it was read at, linked by absolute address into
  `cuioss/git-document-repository`'s concepts and specifications (`AGENTS.md`); the libraries' topology decision is
  read from their merged ADR when it exists, otherwise from `libraries-iteration-2`'s PLAN-18 spec, and the plan says
  which it read.
- **Login and session belong to Token Sheriff** (`AGENTS.md`, ADR-0004): the ADR places no session or login state.
- **The administrator decides** (owner, 2026-12-09): a choice that belongs to an installation is a setting with its
  consequence stated, not a rule of the design.
- At most 100 files in the pull request (the plan changes about 9). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- The ADR states the placement map with its entries, paths and start setting; the default of two repositories and the
  administrator's choices with the consequence of one repository; the test for personal data and references by
  pseudonym and id; rights per content element; the path-scoped human signer; the form of links and addresses with the
  owner's examples (a SAMM assessment by its ULID); every reading path filtered by content element; the frozen
  repository and what a save meets while it lasts; the move; the rollover; what becomes of `configuration`, `directory`, the category repositories and
  `isms-incidents-<year>`; the rejected alternatives; and the implementation order. The parts that depend on R6 and R7
  are marked.
- `configuration.adoc`, AUN-DIR-4, AUN-DP-1, AUN-DP-2, AUN-DP-4 and the other pages of deliverable 2 state the target,
  each marking what is not built yet; the pages left to PLAN-02 or PLAN-03 are listed by name.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: libraries-iteration-2 decided "two repositories by default, `content` (configuration, catalogs,
  documents) and `persons` (person entries, inbox), the latter rotated to remove erased data from history; the
  registry of several repositories stays as an escape hatch for Git-level confidentiality and retention; catalogs in
  `content`" (`git-document-repository` `.plan/orchestrator/libraries-iteration-2/epic.md` § Decisions, read at
  `0f7c7f8` on 2026-12-09); its PLAN-18 D11: "Catalogs live in `content`, not in `persons`".
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: library 0f7c7f8 libraries-iteration-2 epic.md:215-218 and PLAN-18 D11 :123 hold the quotes
- OBSERVED: the library grants no read restriction per path and leaves it to repositories: "None of the five
  documents a read restriction per path"; "The application enforces the rights per repository; the Git server sees
  only the technical user"; "it deletes nothing. After the period the operator deletes the repository as a whole"
  (`git-document-repository` `doc/concepts/data-protection.adoc` § Repositories per Confidentiality and Retention
  Class, read at `0f7c7f8`).
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: library 0f7c7f8 data-protection.adoc:143,149,153-154 hold the quotes
- OBSERVED: a library link is `<alias>:<kind>/<id>` (`git-document-repository` `doc/requirements/git-forms.adoc:121`,
  `doc/concepts/schema-driven-documents.adoc:165`), and a document type names one repository of the registry
  (`schema-driven-documents.adoc:25`), read at `0f7c7f8`.
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: library 0f7c7f8 git-forms.adoc:121 and schema-driven-documents.adoc:165,25 give the link grammar and registry
- OBSERVED: AUN-DP-1 sets six default repositories, `isms-incidents-<year>` with `P5Y` "a default; an organisation sets
  its own with its data protection officer", and leaves open "How the one kind `incident` addresses a repository per
  year" (`doc/specification/data-protection.adoc:14-38`); the incident concept keeps personal details out of the report
  ("they stay in the ticket system", `doc/concepts/category-incident-reports.adoc:101-103`), read at `790da05`.
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: data-protection.adoc:14-38 (AUN-DP-1); category-incident-reports.adoc:102 keeps details in the ticket system
- OBSERVED: AUN-DIR-4 places the catalogs "all in the `directory` repository" (`doc/specification/directory.adoc:88-91`);
  `rights` maps a group to `{repository, actions}` (`doc/specification/configuration.adoc`, `audit-notary.yaml`), read
  at `790da05`.
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: directory.adoc:79-90 (AUN-DIR-4); configuration.adoc:86 rights map
- OBSERVED: AUN-CONF-4: "An unsigned or invalid configuration must not be applied: the last applied one stays in
  force, and each violation is one `ERROR` record naming the commit" (`doc/specification/configuration.adoc`, read at
  `790da05`).
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: configuration.adoc:343-344 (AUN-CONF-4) quotes verbatim
- Verify-first clause: the plan re-reads the libraries' topology, their link grammar and their answer to R6 and R7 at
  its start; if the libraries changed or reversed a decision since `0f7c7f8`, the plan stops and reports to the owner
  before writing the ADR.
  - verdict: unverifiable | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: R6 and R7 appear nowhere in the libraries' epic or PLAN-18 at library HEAD; docs rewritten since 0f7c7f8

## Expected Surface

- OBSERVED: `doc/adr/`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/concepts/data-protection-and-repository-layout.adoc`
- OBSERVED: `doc/concepts/application-architecture.adoc`
- OBSERVED: `doc/README.adoc` [append]

## Dependencies and Sequencing

- Depends on: PLAN-15
- Overlaps with: PLAN-15 (`configuration.adoc`, `architecture-and-modules.adoc`, `application-architecture.adoc`;
  this plan runs right after it and uses its terms).
- Adjacent to: PLAN-02 and PLAN-03 (they run after this plan and write against the map; PLAN-03 rewrites AUN-WEB-3 and
  `canonical-addresses.json`'s design for the address form of decision (z)); the later topology epic (staged by the
  orchestrator after this plan lands); library requirements R6 and R7 (cited, not waited for).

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
