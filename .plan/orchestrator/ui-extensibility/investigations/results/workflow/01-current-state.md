# 01 Current state

The repositories as read on 2026-12-22:
- Audit Notary `7990800e`, the tip of the branch `chore/java-25-baseline` (two commits after `07261135`). In every
  path cited here it is identical to `origin/main` (`b0f6e341`).
- git-document-repository `fd2eb9e` (17 commits after `9639744`; the workflow sources are unchanged in behaviour and
  in line count, the compile target is now Java 25)
- pm-mcp-core `c7ae01734`. The local checkout has since moved five commits on (`fb1405e76`): of what is cited here,
  only the line numbers of the root `pom.xml` moved (by four) and the size of pm-workflow grew (90,183 lines).

Status marks:
- **BUILT**: there is code.
- **MOCK**: the mock and the web app only; the server does not serve it.
- **SPEC**: specified only.
- **STAGED**: scoped by a staged plan of the library, not built.
- **OPEN**: an open question.

## 1. At a glance

```
 git-document-repository        Audit Notary server         web-mock                   web-app
 (git-forms)                    (audit-notary)
 ─────────────────────────      ────────────────────        ──────────────────────     ─────────────────────────
 Workflow.java: one YAML        no workflow at all:         14 workflow.yaml texts     reads transitions[] from
 file with the keys states,     compile dependencies        in 8 category files,       the document read;
 transitions {name, from, to,   git-core and git-store;     2 shapes: submit then      TransitionBar, ReleaseFlow,
 mechanism, verify-identity},   config/Action.java: READ,   release; SAMM (both        StepUpDialog, StageTabs
 stages, deadlines;             EDIT, APPROVE,              types): release only,      (shared); one view
 refuses unknown keys           ADMINISTER_CATALOGS;        while the mock's routes    sends a fixed submit id
                                rights are per repository   and data do submit first
          ▲                                                          ▲
          └─ Audit Notary's file is refused by the library today ────┘
             (keys id, initial, right, step-up are unknown there)
```

The server serves none of the document requests: only status, messages, session, events, due (always empty) and
login. It has no document service, no MCP package, no configuration area and no `categories` module.

The count of 14 texts leaves out three scenario variants of `test-note`, which repeat its file (one with another
text): with them the mock holds 17 texts in 11 files.

## 2. The one lifecycle in use

The lifecycle below is Audit Notary's. The library's built-in default workflow is another one: the states `draft`,
`review`, `approved`, `superseded` with the transitions `edit`, `submit`, `approve`, `rework`, `revise`, `supersede`
(`Workflow.java:110-122`).

```
              submit (edit)                       release (approve, step-up)
  ┌───────┐ ───────────────────► ┌───────────┐ ─────────────────────────────► ┌──────────┐
  │ draft │                      │ in-review │                                │ released │
  └───────┘ ◄─────────────────── └───────────┘                                └────┬─────┘
      ▲        back (edit), only    saves still allowed            once: frozen ───┤ DOCUMENT_RELEASED
      │        if declared                                         many: the first save
      └────────────────────────────────────────────────────────────── starts v<n+1> in draft

 guards   mandatory fields; every applicable stage completed (STAGES_OPEN);
          release: only the revision shown in the diff (CHANGED_SINCE_REVIEW)
 effects  merge into main, version v<n> (the Git ref <collection>/<id>/v<n>), a signed commit;
          incident: report.adoc generated
```

**Two requests, not one.** A submit is `POST /api/v1/documents/{repository}/{id}/transitions/{t}` (PROVISIONAL). The
release is its own request, `POST /api/v1/releases/{repository}/{id}` (SPECIFIED), and `CHANGED_SINCE_REVIEW` belongs
to it (`rest-api.adoc:645-666`). The release request names no reviewed revision yet: the mock answers
`CHANGED_SINCE_REVIEW` by the state it is in (`rest-api.adoc:656`, Decided Lifecycle 14).

**Who reviews today:** the approver who releases, and that may be the person who wrote the document. Review means reading the diff on the
release page.

| Document type | Released | Mock | Specification |
|---|---|---|---|
| SAMM assessment | once | file: release only; routes and data: submit → release | submit → release (`specification/category-samm.adoc:85`, AUN-SAMM-4) |
| SAMM scope | — | the same two-state file as the assessment | no workflow, never frozen (`concepts/category-samm.adoc:294-296`, provisional) |
| incident | once | submit → release | the same, plus stages and deadlines |
| threat model | many | submit → release | the same, plus a periodic review |
| ISMS: policy, ISMS scope, audit report, management review; risk (numbered) | many | submit → release (five byte-identical files) | the same |
| mock document categories: `test-note`, `meeting-minutes`, `supplier-assessment` (two types), `access-review` | many | submit → release | — |

## 3. Every workflow found

| # | Workflow | Status | Shape |
|---|---|---|---|
| W1 | Document lifecycle | MOCK | §2 |
| W2 | Released once, then frozen | SPEC, MOCK; frozen: STAGED (library PLAN-16) | SAMM assessment, incident |
| W3 | Released many times, reopened by a save | SPEC, MOCK; reopen: STAGED (library PLAN-16) | threat model, ISMS, risk |
| W4 | Back to editing | SPEC (UC-DOC-7) | no delivered workflow declares it |
| W5 | An agent requests a release | SPEC (AUN-MCP-6), MOCK; where it is stored: OPEN | see below |
| W6 | Stages | BUILT in the library; MOCK | incident |
| W7 | Deadline clock | partly BUILT in the library; MOCK | incident |
| W8 | Periodic review | SPEC (AUN-TM-3), MOCK | threat model (computed); ISMS document and risk (a typed date) |
| W9 | Linked creation | SPEC (AUN-SAMM-6, AUN-TM-4), MOCK | SAMM gap → risk, threat → risk |
| W10 | Category activation, with a dated exception | SPEC (UC-KND-4), MOCK | document categories |
| W11 | Configuration change, "no second approval" | SPEC (AUN-CONF-5, ADR-0006 of Audit Notary), MOCK | configuration |
| W12 | Directory-entry confirmation | SPEC (AUN-DIR-3), MOCK | own person entry |
| W13 | Repository deletion: three actors | SPEC (AUN-DP-4), MOCK | expired repositories |
| W14 | Person erasure | SPEC (AUN-DP-3), MOCK | persons |

```
 W5  [agent] request_release ─► stored where? (OPEN) ─► Due item ─► [person] submit if in draft ─► release

 W6  triage ─┬─► privacy-assessment   (when personal data are affected)
             ├─► response ─────────► review   (complete: step-up)
             └─► notifications        (when personal data are affected or NIS2 applies)
     each stage: not applicable | open ⇄ completed (complete / reopen); not applicable counts as done;
     submit and release need every applicable stage completed; a completed part is read-only; no assignee

 W7  aware-at ─+24h─ NIS2 early warning ─+72h─ GDPR Art. 33 / NIS2 notification;
     final report: one month after the notification was sent (sent-at + P1M)
     built in the library: due dates by the rules within, review-interval, field;
     the statuses OPEN / MET / MISSED and met-by: STAGED (library PLAN-16)

 W8  released ─(last-review + P6M / P12M / P24M)─► Due ─► "Start the review" ─► save reopens ─► submit ─► release v<n+1>

 W13 expired ─► [catalog administrator] confirm + step-up ─► [configuration administrator] remove from repositories
     ─► [operator] delete the remote; nothing records that the next actor still has work to do
```

**Task-shaped and not modelled as tasks:** W5 (a request to a person), W10 (a Due item for the holders of
`administer-categories`), W12 (a periodic task to oneself), W13 (a hand-over).

## 4. What the five names are today

| Name | Today |
|---|---|
| Release | its own request and page, with step-up and a version; in the library: the mechanism `finalize` |
| Review | five things share the word: the state `in-review`; the release page; *Start the review* (threat model); the incident stage `review`; the Due kind `review` (which itself means both "in review" and "periodic review due") |
| Confirm | step-up ("confirm your identity"), a danger dialog, or the periodic confirmation of a directory entry; not modelled |
| Act | the design word for any control; a transition is a *status act* drawn by `TransitionBar` |
| Task for someone | does not exist. Nearest: rows with an issue id in the incident stages `response` (with a *role*) and `review`; the library's designed, computed role task (GDR-INBOX-6, a requirement of the planned module `git-messaging-inbox`); person assignment deferred (library ADR-0014 D16) |

## 5. Defects found on the way

| Defect | Where |
|---|---|
| The SAMM mock contradicts itself: its category file declares release only, its routes and data do submit then release | `admin-category-samm.json` against `release.json:1380`, `specification/category-samm.adoc:85` |
| One view sends a hard-coded submit id instead of an offered one | `views/samm/AssessmentSheet.svelte:188` (and the labels at `:243-249`, `:267`) |
| Three more submit ids are constants in `lib/`: one is compared to pick a reason text, two have no importer | `lib/incidents/model.ts:30` (used at `IncidentSheet.svelte:388`); `lib/threats/model.ts:31`, `lib/isms/risks.ts:35` |
| The act-id prefix is inconsistent: the type id for `incident.*` and `threat-model.*`, the category id for `isms.*`, `samm.*` and the mock categories | mock category files, `rest-api.adoc` Decided Lifecycle 6 |
| The library refuses Audit Notary's workflow file (unknown keys) | `Workflow.java:554-566`; the library's staged PLAN-15 |
| 48 links in 13 pages point to the library's `doc/specification/`, which does not exist. 47 targets exist in the library's `doc/requirements/`; one names an anchor that exists nowhere (`git-store.adoc#store-configuration`, which is `#GDR-STORE-20`). PLAN-40 deliverable 1 fixes one of the 48 | for example `staged-documents.adoc:69,138,239`, `architecture-and-modules.adoc:103`, `configuration.adoc:333` |

## 6. The two engines that exist

| | git-forms `Workflow` | pm-workflow |
|---|---|---|
| Size | `Workflow` 698 lines, `DocumentTransitions` 870, `Stages` + `StageChecks` 568, `Deadlines` 528; the transition machinery behind them (`TransitionStep` 692, `TransitionRunner`, `TransitionContext`, `TransitionSave`, `TransitionOutcomes`, `DraftStaging`, `UnchangedSave`, `StateMerge`, `CloneReader`) ≈ 3,500 more | 88,633 lines in 28 packages; `ast`, `dsl`, `verify`, `engine`, `diagram` = 26,031, of which a large part is plan-specific (03C §9) |
| Format | YAML, keys checked | the line DSL in `.pmwf` files (`.cwf` in the core, WFC-D7) with a mandatory frontmatter, `call`, `migrate`; printer round trip |
| Runtime | applies one transition per request, inside the store's per-attempt step | `advance(status, event)` → a step with the new status; the pure overloads leave persisting to the caller; during an advance the engine starts jobs, creates queue tasks and runs primitives through ports |
| State | the field `state` of `document.yaml` (numbered kind: of the entry file) | `WorkflowStatus` (pm-core, 32 components, most of them plan state); it holds no unit id of its own (a call frame names its caller and its callee) and no unit version beyond the plan's `instanceVersion` |
| Who acts | whoever the application lets call: the library has no rights; it checks the state and, where declared, calls `IdentityVerifier` | one operator, plus model roles; an operator act carries no actor |
| Guards | — | a three-valued evaluator exists; at HEAD nothing evaluates a link guard at run time (`GuardEvaluator.evaluate` has no caller outside its own class in main sources) |
| Extras | stages, deadlines, identity verification | sub-workflows, 12 static and 2 composition rules, compiled plan invariants, Mermaid, AsciiDoc, terminal and layout diagrams |
