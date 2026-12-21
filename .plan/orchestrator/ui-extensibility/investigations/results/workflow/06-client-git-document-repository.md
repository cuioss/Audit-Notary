# 06 Client: git-document-repository

**Goal:**
- The library hosts `workflow-core` (04 §4).
- `git-forms` runs every document workflow on the core and ships the review unit and the guard atoms (Q11).
- The instance files (`status.yaml`, `reviews/`, `tasks/`) sit beside the document.

The library says *finalize* and *version*, never *release* (the constraint of PLAN-15/16, owner, 2026-12-08).

## 1. Modules

```
 git-document-repository
 ├── workflow-core   NEW   format · parser · rules · runtime · diagram     (no Git)
 ├── git-core
 ├── git-store       ──► git-core                    small changes (§3)
 ├── git-forms       ──► git-store, workflow-core    the client
 ├── git-directory
 ├── git-timestamp
 └── git-testing
```

## 2. What changes in `git-forms`

| Today | Afterwards |
|---|---|
| `Workflow.java` (698): YAML parser, key checks, built-in default workflow | the core reads the unit; the default workflow becomes a shipped unit; `stages.yaml` and `deadlines.yaml` keep today's keys |
| `DocumentTransitions` (870), `TransitionCall` (183), `Transition` (71), `TransitionStep` | one act = `advance` inside the per-attempt step, on the tip (03 §4) |
| `Mechanism` (`intermediate-save`, `save`, `finalize`) | pure primitives (`doc.save`, `doc.submit`, `review.record`, …); finalize is the act attribute `finalize`, applied by the writer after `advance` |
| `verify-identity` per transition | the act attribute `step-up`; `IdentityVerifier` runs before the attempt |
| the state in `document.yaml` | `status.yaml` (03 §7); `document.yaml` holds content only |
| — | `reviews/`, `tasks/`: the records, their writers and their queries (03 §5, §6) |
| — | the unit `document.review` and the atoms `doc.*`, `review.*` (03 §3, §4); `AccessCheck` (library PLAN-15) answers rights |
| — | the offer query `{id, to, right, stepUp, release, granted, reason}` |
| `Stages`, `StageChecks`, `Deadlines` | stay; stage `verify` added (WF-V1); "since the state was entered" reads the history of `status.yaml` |
| GDR-FORMS-11 index field "state" | the outer unit's state; the review unit's state is not indexed |
| numbered kinds | `<number>.status.yaml`, `.reviews/` and `.tasks/` beside the entry, in its finalize path set (03 §7) |

## 3. What changes in `git-store`

| Change | Why |
|---|---|
| the per-attempt step can host `advance` and write several paths in one commit | 03 §4 |
| a pinned finalize compares the content tree, excluding instance paths, not the commit id | an instance-only commit must not void a review (WF-I4) |
| a `main` write of `tasks/` alone is allowed for a frozen document | verification after the finalize (03 §7, WF-V3) |

## 4. Requirements, decisions and plans in the library

| Item | Change |
|---|---|
| GDR-FORMS-5, -7 (workflow format, verify-identity) | rewritten: the format is the core's; step-up is an act attribute |
| GDR-FORMS-6 (deadlines) | kept; the file is `deadlines.yaml` |
| GDR-INBOX-6 ("a task must never be stored") | amended: the acts a state offers stay computed; an assigned task is stored |
| ADR-0014 D13 (a task is never stored; a stage creates none; no one marks a task done) | superseded (owner, 2026-12-21); a stage with `verify` creates a verification task |
| ADR-0014 D15 (an agent's finalize request is a message to the `notify:` holders) | superseded: it is a task of kind `release-request`; creating a task may send one inbox message; `notify:` is dropped |
| ADR-0014 D16 (person assignment deferred) | superseded: a task names a person or a role |
| library PLAN-15 (format, `right`, query of transitions, state-level `right:` for saves) | re-scoped onto the core: `right` becomes an act attribute plus the atoms `doc.may-*`; the query becomes `offer`. Staged, not running |
| library PLAN-16 (frozen, reopen on save, reviewed revision, four-eyes, deadline rules) | re-scoped: frozen and reopen are the ONCE and MANY shapes; four-eyes is `document.review`; the reviewed revision is the content tree (§3); `DOCUMENT_FROZEN` gains the `tasks/` exception. Staged, not running |
| `storage-engine.adoc:144` ("the library enforces no four-eyes rule") | rewritten |
| `handover-audit-notary.md` | replaced by this set |

## 5. Steps

```
 1 the workflow-core module arrives (05 step 2)
 2 git-forms: status.yaml + runtime for the existing default workflow, behaviour unchanged
 3 git-store per-attempt hosting; primitives, atoms, offer, act attributes
 4 reviews/ and tasks/ records and queries; document.review; content-tree revision
 5 stage verify; the frozen tasks/ exception
 6 requirements, ADR-0014 and concepts rewritten; PLAN-15/16 re-scoped
```

## 6. Risks

| Risk | Handling |
|---|---|
| stored documents carry their state in `document.yaml` | the libraries may break the stored format before 1.0 without migration (owner, 2026-12-08); Audit Notary has no production data |
| a primitive with side effects re-run on a new tip | primitives are pure; only the writer acts (finalize) |
