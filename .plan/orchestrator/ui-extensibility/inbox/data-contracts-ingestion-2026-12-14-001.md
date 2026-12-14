envelope_version=1
sender_type=orchestrator
sender_id=data-contracts-ingestion-2026-12-14
epic=ui-extensibility
kind=finding
created=2026-12-14T11:42:58Z

# Configuration files as contracts: proposals for the configuration-format concepts (code and spec follow-ups)

Where it comes from:
- The article "Wie Data Contracts Governance in verteilten Datenprodukten automatisieren" (Ole Bause, heise Developer,
  2026-12-11). Its framework is cited here, not copied: a *policy* says what must hold, a *standard* (a schema) how it
  can be written, the *contract* (the file) declares the case, and only a *control* checks or enforces it. A schema
  *allows* a field without *requiring* it, so requiring it is a policy check above the schema. Each requirement passes
  four stages: declare; validate the file, and the real data against it; enforce in the component that acts; monitor
  what only shows in operation. Consequences are graded and decided in advance (block, warn, escalate, mark limited),
  and exceptions are time-boxed. A check proves presence and form, not adequacy.
- A read-only analysis of this repository at `f1013f4`, made in an ingestion session on 2026-12-14. It asked whether
  Audit Notary's configuration files follow one common contract: precondition, responsibility, version, validation and
  consequence. Nothing in this repository was changed. A sibling message with the library side went to the inbox of
  `libraries-iteration-2` in `cuioss/git-document-repository`.

## The finding in one paragraph

There is a principle, not yet a contract. ADR-0007 and the validation section of
`doc/specification/configuration.adoc` give a strong rule (complete structure, signed commit, validated before it
takes effect, unknown keys refused), but it is detailed only for `audit-notary.yaml` and the planned module files.
The category files are specified in other places:
- a `DRAFT` use case (`doc/use-cases/09-categories.adoc`);
- REST problem codes (`doc/specification/rest-api.adoc:5704-5710`);
- the library's formats.

The release-side files each follow their own convention. The staged concept plans PLAN-03, PLAN-16 and PLAN-17 are
where a common contract would be written. Every proposal below names its plan; the epic decides what to take and how
to cut it.

## Proposals

### C1. One configuration contract for every configuration file kind (PLAN-03, deliverable 3)

- **Target:** one section in `doc/specification/configuration.adoc` (or an ADR) that every configuration file follows,
  as a table with one row per kind:
  - `audit-notary.yaml`;
  - the files of a category or module: `category.yaml`, `kinds.yaml`, schema, workflow, template, recipes, messages;
  - the catalog declarations;
  - `texts/`;
  - `samm.yaml`.
- **What the table fixes per kind:**
  - where the schema lives and the version field;
  - the unknown-key policy: refused, with `x-` reserved for extensions;
  - the validation points: draft, save, apply, start, offline;
  - the error shape: file, pointer, code, never a value;
  - the right that owns the kind and the severity of each rule (see C3);
  - the monitoring signal.
- **Built today:**
  - Unknown keys are refused for `audit-notary.yaml` (`configuration.adoc:257-261`; ADR-0007).
  - They are not stated for `category.yaml`, recipes or catalog declarations.
  - "Off" is defined twice:
    - `configuration.adoc:129-136` keeps a switched-off category in the list with `off: true`;
    - `doc/use-cases/09-categories.adoc:403-405` says "anything not listed is off".

### C2. Name the split between schema and policy (PLAN-03 deliverable 3; PLAN-16 deliverable 1)

- **Target:** state as a principle that the schema says what *may* appear and named policy checks, each with its own
  code, say what *must* appear. Give the module files and the SAMM tailoring the same split.
- **Built today:**
  - The split already exists for `audit-notary.yaml`, unnamed. "The schema requires no key but `application-version`"
    (`configuration.adoc:186-188`), while "a scalar setting missing from a configuration the application wrote
    completely" is a separate validation rule (`configuration.adoc:257-261`).
  - PLAN-16's "every business function and security practice listed" is such a policy check, not a schema rule.

### C3. A severity per rule, warnings shown without blocking (PLAN-03 deliverable 3; PLAN-17 deliverable 3)

- **Target:** a severity column for every configuration and category rule, decided in advance: `error` blocks, `warning`
  is shown in the administration views. Candidates for `warning`:
  - an unknown icon;
  - a German text equal to the English one outside a named list (PLAN-14 deliverable 3);
  - a business function left empty.
- **Built today:** the category codes already have `severity` `error` / `warning` (`rest-api.adoc:5709-5710`). The
  configuration codes have only errors.

### C4. Published schema files, and CI validation of the configuration repository (the configuration-format implementation plan after PLAN-03)

- **Target:** the schemas are files a CI job and an editor can use, and the deployment documents a CI recipe that runs
  `--validate-config` over the configuration repository on every push.
- **Why it matters:** a configuration change takes effect with the administrator's own save and "needs no second
  approval" (`configuration.adoc:617`). The offline check is therefore the only place a second, mechanical look can
  happen before a change is applied. Decide whether the recipe is recommended or required.
- **Built today:**
  - The offline check is offered "for example in the CI of the Git server" (`doc/concepts/application-architecture.adoc:191-192`;
    `09-categories.adoc:142-143`).
  - No `*.schema.json` file exists in the repository yet. The bundled schema that `configuration.adoc` names is
    specified but not built.

### C5. A version for category definitions, recorded with each saved document (PLAN-03 deliverable 3; needs the library)

- **Target:** answer the open point "Schema evolution" of `09-categories.adoc:365-367`. Each document type's schema has
  a version (or the configuration commit is used). Each saved document records it, so the compatibility report has a
  baseline and a released document can be shown and validated against the schema it was saved with.
- **Built today:** the point is open, and the library has no notion of either. The library side (recording the
  configuration revision with a save) is proposed in the sibling message to `libraries-iteration-2`.

### C6. Time-box "confirmed, not blocked" (PLAN-17 deliverable 1; UC-KND-4)

- **Target:** a confirmed activation that leaves saved, unreleased documents invalid becomes a dated, recorded exception:
  - a trailer or a configuration entry with an end date;
  - a Due item for the category administrators until the documents validate again;
  - after the end date, a warning in the administration views.
- **Built today:** "Decided provisionally: confirmed, not blocked; released documents never count"
  (`09-categories.adoc:378-381`). There is no deadline and no follow-up for the failing documents.

### C7. Drift monitors (AUN-GEN-5; PLAN-17 deliverable 1)

- **Target:**
  - metrics for the lag of the applied configuration commit behind the head, rejected and skipped commits, and frozen
    repositories;
  - a scheduled re-check of stored documents against the current schemas, which would make C6 measurable.
- **Built today:** the management port reports the applied commit and whether it is the head. A skipped newer version
  logs one `WARN` (`configuration.adoc:465-469`).

### C8. A named owner per category and module (PLAN-03 deliverable 1; PLAN-17 deliverable 1)

- **Target:** an optional `owner` (a team or a role, as a catalog reference) in `category.yaml` and in the module files,
  shown in the administration views. A right says who *may* change a file; an owner says who *answers* for it and
  agrees changes with its users.
- **Built today:**
  - Rights only: `administer-configuration`, `administer-categories`, `administer-catalogs`.
  - The commit trailers name the author's pseudonym, not an owner.

### C9. The layout of the configuration area (PLAN-03 deliverable 1; PLAN-14 deliverable 1; PLAN-16 deliverable 1)

- **Target:** extend the configuration area's layout for:
  - the planned per-module files;
  - the catalog declarations;
  - the SAMM language variants.

  The path scope of the second writer follows the new layout. Settle where the pinned SAMM model versions live, since
  ADR-0007 calls them structure.
- **Built today:**
  - "The configuration area's path holds exactly three entries ... `audit-notary.yaml`, `categories/<category>/` and
    `texts/`" (`configuration.adoc:660-664`).
  - `samm.yaml` is specified in the SAMM content repository.

### C10. Name the limit of each presence check (PLAN-14 deliverable 3; the validation section)

- **Target:** one sentence per check that proves presence only, so a green check is not read as a verdict on adequacy:
  - "both languages hold the same keys" (`doc/specification/web-app.adoc:530`);
  - `MESSAGES_MISSING`;
  - the `FILE_NOT_FOUND` of the GDPR information text.

  Each such check proves presence, not translation or legal adequacy.

## Recommended actions

1. Take C1, C2 and C5 into PLAN-03 deliverable 3. Take C9 into PLAN-03 deliverable 1. These are concept text; PLAN-03 is
   documents only, so no code waits on them.
2. Take C3 and C6 into PLAN-17 (its rule views and the UC-KND-4 change). Take C7 into PLAN-17 deliverable 1, or into the
   implementation plan of the configuration format.
3. Put C4 into the implementation plan of the configuration format when PLAN-03's review cuts it. The decision between
   "recommended" and "required" is the owner's.
4. Add C8 to PLAN-03 deliverable 1, or drop it with a reason.
5. Take C10 into PLAN-14 deliverable 3. It is one sentence per check.
6. C5 needs the library: the sibling message proposes recording the configuration revision with every save. Read that
   message's answer before PLAN-03 settles the format.

The epic decides how to cut and order the work. Under the standing rule for leftovers, any item that fits no staged plan
goes to PLAN-20.
