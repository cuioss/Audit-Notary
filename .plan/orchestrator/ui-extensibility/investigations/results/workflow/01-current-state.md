# 01 Current state

The repositories as read on 2026-12-21:
- Audit Notary `07261135`
- git-document-repository `9639744`
- pm-mcp-core `c7ae01734`

Status marks:
- **BUILT**: there is code.
- **MOCK**: the mock and the web app only; the server does not serve it.
- **SPEC**: specified only.
- **OPEN**: an open question.

## 1. At a glance

```
 git-document-repository        Audit Notary server         web-mock                   web-app
 (git-forms)                    (audit-notary)
 ─────────────────────────      ────────────────────        ──────────────────────     ─────────────────────────
 Workflow.java: YAML,           no workflow at all:         workflow.yaml files in    reads transitions[] from
 states, transitions            depends on git-core and     admin-category-*.json      the document read;
 {name,from,to,mechanism,       git-store only;             one shape: submit,         TransitionBar, ReleaseFlow,
 verify-identity},              config/Action.java:         then release;              StepUpDialog, StageTabs
 stages, deadlines;             EDIT, APPROVE               SAMM: release only         (shared); SAMM hard-codes
 refuses unknown keys                                       (contradicts spec)         'samm.submit'
          ▲                                                          ▲
          └─ Audit Notary's file is refused by the library today ────┘
             (keys id, initial, right, step-up are unknown there)
```

## 2. The one lifecycle in use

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
 effects  merge into main, tag <collection>/<id>/v<n>, signed; incident: report.adoc generated
```

**Who reviews today:** the approver who releases, and that may be the author. Review means reading the diff on the
release page.

| Document type | Released | Mock | Specification |
|---|---|---|---|
| SAMM assessment | once | release only, without submit | submit → release (AUN-SAMM-3) |
| incident | once | submit → release | the same, plus stages and deadlines |
| threat model | many | submit → release | the same, plus a periodic review |
| ISMS: policy, ISMS scope, audit report, management review; risk | many | submit → release (five byte-identical files) | the same |
| mock document categories (note, minutes, …) | many | submit → release | — |

## 3. Every workflow found

| # | Workflow | Status | Shape |
|---|---|---|---|
| W1 | Document lifecycle | MOCK | §2 |
| W2 | Released once, then frozen | SPEC, MOCK | SAMM, incident |
| W3 | Released many times, reopened by a save | SPEC, MOCK | threat model, ISMS, risk |
| W4 | Back to editing | SPEC (UC-DOC-7) | no delivered workflow declares it |
| W5 | An agent requests a release | MOCK; where it is stored: OPEN | see below |
| W6 | Stages | BUILT in the library; MOCK | incident |
| W7 | Deadline clock | partly BUILT in the library; MOCK | incident |
| W8 | Periodic review | MOCK | threat model (computed); ISMS document and risk (a typed date) |
| W9 | Linked creation | MOCK | SAMM gap → risk, threat → risk |
| W10 | Category activation, with a dated exception | MOCK | document categories |
| W11 | Configuration change, "no second approval" | MOCK | configuration |
| W12 | Directory-entry confirmation | MOCK | own person entry |
| W13 | Repository deletion: three actors | MOCK | expired repositories |
| W14 | Person erasure | MOCK | persons |

```
 W5  [agent] request_release ─► stored where? (OPEN) ─► Due item ─► [person] submit if in draft ─► release

 W6  triage ─┬─► privacy-assessment   (when personal data are affected)
             ├─► response ─────────► review   (complete: step-up)
             └─► notifications        (when personal data are affected or NIS2 applies)
     each stage: open ⇄ completed (complete / reopen); submit and release need every applicable stage completed;
     no assignee

 W7  aware-at ─+24h─ NIS2 early warning ─+72h─ GDPR Art. 33 / NIS2 notification ─+1 month─ final report
     OPEN ─(met-by field set)─► MET        OPEN ─(time passes)─► MISSED (stays visible)

 W8  released ─(last-review + P6M / P12M / P24M)─► Due ─► "Start the review" ─► save reopens ─► submit ─► release v<n+1>

 W13 expired ─► [catalog admin] confirm + step-up ─► [config admin] remove from repositories ─► [operator] delete the
     remote; nothing records that the next actor still has work to do
```

**Task-shaped and not modelled as tasks:** W5 (a request to a person), W10 (an exception with an end date for a role),
W12 (a periodic task to oneself), W13 (a hand-over).

## 4. What the five names are today

| Name | Today |
|---|---|
| Release | a transition into the last state: its own request, its own page, step-up and a tag |
| Review | five things share the word: the state `in-review`; the release page; *Start the review* (threat model); the incident stage `review`; the Due kind `review` |
| Confirm | step-up ("confirm your identity"), a danger dialog, or the periodic confirmation of a directory entry; not modelled |
| Act | the design word for any control; a transition is a *status act* drawn by `TransitionBar` |
| Task for someone | does not exist. Nearest: rows with an issue id and a *role* in the incident stages `response` and `review`; the library's specified, computed role task (GDR-INBOX-6); person assignment deferred |

## 5. Defects found on the way

| Defect | Where |
|---|---|
| SAMM mock workflow has no submit; spec and web app expect `samm.submit` | `admin-category-samm.json` against `category-samm.adoc:85`, `AssessmentSheet.svelte:188` |
| SAMM view hard-codes its submit instead of rendering `transitions[]` | `AssessmentSheet.svelte:180-250` |
| The library refuses Audit Notary's workflow file (unknown keys) | `Workflow.java:554-566`; the library's staged PLAN-15 |
| 48 links in 13 pages point to the library's `doc/specification/`, which does not exist (the library has `doc/requirements/` and `doc/concepts/`) | for example `staged-documents.adoc:69,138,239`, `architecture-and-modules.adoc:102` |

## 6. The two engines that exist

| | git-forms `Workflow` | pm-workflow |
|---|---|---|
| Size | `Workflow` 698 lines, `DocumentTransitions` 870, `Stages` + `StageChecks` 568, `Deadlines` 528 | 88,600 lines; format, parser, validation, runtime and diagram ≈ 26,300 |
| Format | YAML, keys checked | the `.pmwf` line DSL, a frontmatter, `call`, `migrate`; printer round trip |
| Runtime | applies one transition per request | `advance(status, event)` → new status; the caller persists it |
| State | the state in `document.yaml`, the trailers | `WorkflowStatus` (pm-core, 32 components, mostly plan state) |
| Who acts | anyone with the right | one operator, plus model roles |
| Extras | stages, deadlines, step-up | sub-workflows, three-valued guards, 12 static and 2 composition rules, Mermaid and table diagrams |
