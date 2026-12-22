# 06 Research: what other workflow engines do

How established products solve the three problems this set designs, and what follows for it: binding a name in a
definition to code (04C), changing a definition while instances run (03C §3.3, 03D §9), and review rules (03D §3 to
§6).

**How it was done.** The documentation pages listed in §5 were fetched on 2026-12-22 and read through a summarising
fetch tool. Every statement about a product carries the key of the page it was read on. Nothing is quoted verbatim,
because the tool's wording is not the page's: check the page before a sentence goes into a specification. What no
page said is marked *not verified*.

## 1. The result in one table

| Topic | The design is confirmed in | The design is challenged in | Candidates (§6) |
|---|---|---|---|
| Binding | an explicit binding map without registry; resolution of every id at load; declared parameters and outcomes; guards composed of named atoms | nothing | R1 to R3 |
| Changing a definition | checking every open instance before activation; same-named states map to themselves; effects returned as data | never loading an old version, which no product does by default; ids drawn inside a re-run step | R4 to R7 |
| Review | voiding every approval on a content change; scoping "editor" to the version; identity from the authenticated actor; a variant change that holds at once | no way out when every approver has edited, where every product ships one; a `changes` verdict that any edit lifts | R8 to R12 |

## 2. Binding a name to code

| Product | Reference in the definition | Bound to code by | Checked when |
|---|---|---|---|
| XState v5 | a name, or an object with a name and named parameters [X2][X3] | an explicit map given to `setup()`; `provide()` returns a new machine with replaced implementations and leaves the original unchanged [X1][X4] | missing implementation at run time: not verified |
| Spring Statemachine | a guard or action object, an expression, or in a UML model a bean id [S1] | the Spring context, or without beans a resolver with `registerAction` and `registerGuard` [S1] | whether its model verifier covers unresolved names: not verified |
| Camunda 8 (Zeebe) | a job type, static or computed by an expression when the task is activated [C1] | workers that poll for a type; matching is case-sensitive [C2] | never: a job without a worker waits [C2] |
| Camunda 7, Flowable | a class name, a delegate expression or an expression [C3][F1] | class name, resolved late | when execution first reaches the task; a missing class fails there [C3][F1] |
| AWS Step Functions | a resource identifier per task; choice rules are data, not code [A1] | the service | a validation call returns diagnostics with a code and a location, and says their wording and order are no contract [A2] |
| W3C SCXML | conditions are expressions of the document's data model; custom actions are extension elements [W1] | the platform | rejecting an ill-formed expression at load is optional; a condition that fails to evaluate counts as false [W1] |
| CNCF Serverless Workflow | a call by name to a function the document itself declares [SW2] | the declaration in the document | input and output schemas are validated by the runtime [SW2] |
| Stateless4j | code only, through a builder; no text format [J1][J2] | direct object references | at configuration, partly [J2] |

**What follows:**
- **The dialect builder of 04C §4.5 is the common answer** to "no registry and no reflection": XState's `setup()` and
  Spring's resolver are the same shape [X1][S1].
- **Late binding is the documented failure.** Camunda 7 and Flowable fail in the middle of a process, and Zeebe waits
  without an error [C3][F1][C2]. The verifier's binding rule (04C §5) avoids both.
- **A computed id defeats a static check** [C1]. The core's grammar has none, and should keep none.
- **Untyped or silently dropped parameters are the other documented failure:** every injected field is an expression
  in Camunda 7 [C3], a wrong path fails at run time in Step Functions [A1], and SCXML drops a parameter whose name
  the child does not declare [W1]. Declared parameters checked at load (WFC-D3, 04C §4) are the remedy; Serverless
  Workflow's schemas are the positive model [SW2].
- **A guard error must not read as "false".** SCXML does that [W1]. The core's third value, undecided, is the better
  answer (WFC-X3).
- **Jira names the same three parts** as this set: a condition decides whether a transition is offered, a validator
  checks the input before it runs, a post function runs after it [J3]. Jira hides a transition whose condition
  fails; this set shows it with its reason (WFD-X4).

## 3. Changing a definition while instances run

| Product | Running instances by default | Moving one to the new definition |
|---|---|---|
| Temporal | replayed against the deployed code; a mismatch fails the execution [T1] | a version branch in code, recorded in the history [T2]; or worker versioning, which pins an execution to one deployment version [T3] |
| Camunda 7 | stay on the version they started in [C5] | a migration plan that maps activities; activities with equal ids can be mapped by default [C4] |
| Camunda 8 | pinned | mapping instructions for every active element, each enclosing subprocess included; validated first, applied all or nothing [C6] |
| Flowable | migration is opt-in [F2] | a mapping; same-id activities need none; a validation call [F2] |
| AWS Step Functions | keep the previous definition; versions are immutable [A4][A5] | none described [A4][A5] |
| XState v5 | a stored snapshot is restored into the current machine | none; the page warns that a changed machine may not fit a stored state, and validates nothing [X6] |
| Azure Durable Functions | replayed against the new code [D2] | a version attached to the instance, or side-by-side deployment [D2] |
| Restate | pinned to an immutable deployment [R1] | pause and resume on a new deployment [R1] |
| DBOS | tagged with the application version; only a matching version recovers them [B1] | a patch marker in code [B1] |

**Pitfalls the pages document:**
- **Meaning is not checked.** Camunda 8 says a mapping onto a task that expects other inputs runs it with wrong
  data, and that nothing is re-evaluated for the active elements [C6].
- **Called instances are not touched** by a migration of the caller, in Camunda 7 and 8 [C4][C6].
- **Stored data may not fit the new definition**, and validation does not catch it [C4][D2].
- **Old code must outlive its instances:** Temporal's branch stays until the old executions have left retention
  [T2]; Restate keeps a deployment until it is drained [R1].

**On re-execution:** the replay engines demand that user code is deterministic and supply time, random numbers and
ids themselves [T4][D1][R1][B2]. Durable Functions derives its ids from inputs, bans environment and static reads and
warns about iterating an unordered map [D1]. XState's pure transition function is the closest match to `advance`: it
returns the next state and the actions as data, and executes none [X7].

**What follows:**
- **Never loading an old version (03D §9) is the outlier.** Every product pins by default. The design holds only
  because an instance stores no history: a state, and frames. It has no escape for a change that a map of state names
  cannot express (R4).
- **The check of every open document before an activation matches Camunda's two-stage validation** [C4][C6] and is
  the stricter form of it. The case it does not cover is already listed as not designed: a unit that changes with a
  release instead of an activation (README, Left open). The research gives no reason to leave that open (R5).
- **Frames:** `normalise` maps every frame (03C §3.3), which is what Camunda 8 demands of every enclosing scope
  [C6]. Not specified: a frame whose caller state is no longer a call state after the migration (R6).
- **Arguments:** re-reading literal arguments from the call site (03D §9) avoids the wrong-data case, because the
  verifier has checked the new call site against the new callee.
- **Skipped versions:** an instance may be read two versions later. The rule that a unit keeps its `migrate` lines
  as long as an instance may stand in the old state covers it only if `normalise` follows a chain `a -> b`, `b -> c`
  to its end. 03C does not say so (R6).
- **Ids inside the step.** 03D §4 gives every attempt the same clock value. A review record and a task are named by
  a ULID, which has a random part: drawn inside the step, a re-run would name the file differently. This was a gap,
  and it is closed in 03D §4 and 03C §5: the id is fixed before the first attempt, like the instant.
- **Purity needs more than a clock rule** (R7).

## 4. Review rules

| Rule of this set | Gerrit | GitHub | GitLab |
|---|---|---|---|
| The author cannot approve | a submit requirement can exclude the uploader of the latest patch set; author and committer predicates can be defeated by forge permissions [G2][G3] | the author of a pull request cannot approve it [H3] | by default the author cannot approve [L1] |
| An editor cannot approve | only the latest uploader [G3] | optional: the last push must be approved by someone else; GitHub calls it a compromise and dismissing stale reviews the safer choice [H1] | optional: no approval by anyone who added a commit; after a rebase the rebaser is excluded too [L1] |
| A content change voids approvals | a copy condition per label decides which votes survive a new patch set; a change without a code change, or a trivial rebase, can keep them [G1] | optional: stale approvals are dismissed on any change of the diff [H1][H4] | by default approvals are removed when changes are added; identical patches keep them [L1] |
| `changes` blocks | — | blocks only where reviews are required, until the same reviewer approves or someone with write permission dismisses the review [H1][H3] | — |
| A way out | an override condition, documented for a trusted bot or an emergency [G2] | administrators bypass unless that is switched off; bypass lists per ruleset [H1][H5] | if a rule lists too few approvers, other roles count [L2] |
| A changed rule on open reviews | not verified [G1][G2] | — | applies to existing merge requests when overrides are not allowed [L2] |
| Automation | — | a pull request by its coding agent needs one more approval, and the last push must be approved by a person [H4] | automation should wait until commits are processed before approving [L1] |

Further:
- **Tasks.** In Camunda 7 an assignee is a direct assignment and candidates fill a task list; the engine does not
  check that a named user exists [C7]. In Camunda 8 candidates scope what a role may do, and only when authorisation
  is enabled [C8][C9]. No official four-eyes pattern was found: not verified.
- **Signed records.** 21 CFR Part 11 requires of a signed record the printed name of the signer, the date and time,
  and the meaning of the signature (review, approval, responsibility, authorship); the signature must be linked to
  its record so that it cannot be transferred; a change must not obscure what was recorded before [P1][P2].
  GitLab offers re-authentication on approval for this purpose [L1].

**What follows:**
- **Voiding every approval on any content change is the safe side**, by GitHub's own statement [H1]. Gerrit and
  GitLab show what a "trivial change keeps approvals" option costs: a precise predicate [G1][L1]. None is needed now.
- **"Content" needs a boundary.** The revision is a digest over the content paths (03D §5). Whether a change of
  tags or of a title voids an approval follows from where those live, and should be stated (R8).
- **The rule "an editor cannot approve" is stricter than every default looked at, and all three products ship a way
  out** [G2][H1][L2]. The owner has decided against one (README). What the design lacks is not the override but the
  signal: a document that no one can approve any more looks like any other document in review (R9).
- **Identity from the authenticated actor** is right: Gerrit warns that Git author and committer can be forged
  [G2]. The check in CI reads the `Actor` trailer, which the application writes and signs (03D §5).
- **A `changes` verdict that any content save lifts** is weaker than GitHub's rule, where the same reviewer must
  approve or the review is dismissed by name [H1][H3] (R10).
- **A variant change that holds at once** matches GitLab's behaviour when overrides are not allowed [L2]. GitLab's
  widening of the approver pool for an unsatisfiable rule [L2] is the thing not to copy.
- **The review record has the Part 11 shape** (who, when, meaning, the exact revision), with two differences to
  know: the signer is a pseudonym that stops resolving after an erasure (WFD-T7), and a verdict asks no step-up
  (R11, R12).

## 5. Sources

| Key | Page |
|---|---|
| X1 to X7 | XState: `stately.ai/docs/setup`, `/guards`, `/actions`, `/machines`, `/invoke`, `/persistence`, `/pure-transitions` |
| S1 | Spring Statemachine reference: `docs.spring.io/spring-statemachine/docs/current/reference/` |
| C1, C2 | Camunda 8: `docs.camunda.io/docs/components/modeler/bpmn/service-tasks/`, `…/components/concepts/job-workers/` |
| C3 | Camunda 7: `docs.camunda.org/manual/latest/user-guide/process-engine/delegation-code/` |
| C4, C5 | Camunda 7: `…/user-guide/process-engine/process-instance-migration/`, `…/process-versioning/` |
| C6 | Camunda 8: `docs.camunda.io/docs/components/concepts/process-instance-migration/` |
| C7 | Camunda 7: `docs.camunda.org/manual/latest/reference/bpmn20/tasks/user-task/` |
| C8, C9 | Camunda 8: `docs.camunda.io/docs/components/modeler/bpmn/user-tasks/`, `…/components/concepts/access-control/user-task-access-restrictions/` |
| F1, F2 | Flowable: `flowable.com/open-source/docs/bpmn/ch07b-BPMN-Constructs`, `…/ch08-ProcessInstanceMigration` |
| A1 | Amazon States Language: `states-language.net/spec.html` |
| A2 | AWS: `docs.aws.amazon.com/step-functions/latest/apireference/API_ValidateStateMachineDefinition.html` |
| A4, A5 | AWS: `…/apireference/API_UpdateStateMachine.html`, `…/latest/dg/concepts-state-machine-version.html` |
| W1 | W3C SCXML: `www.w3.org/TR/scxml/` |
| SW2 | Serverless Workflow: `github.com/serverlessworkflow/specification`, `dsl-reference.md` (main) |
| J1, J2 | Stateless4j: `github.com/stateless4j/stateless4j`, `README.md` and `StateConfiguration.java` (master) |
| J3 | Jira: `support.atlassian.com/jira-cloud-administration/docs/configure-advanced-issue-workflows/` |
| T1 to T4 | Temporal: `docs.temporal.io/workflow-definition`, `/develop/java/versioning`, `/production-deployment/worker-deployments/worker-versioning`, `/develop/java/side-effects` |
| D1, D2 | Azure Durable Functions: `learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-code-constraints`, `…/durable-functions-versioning` |
| R1 | Restate: `docs.restate.dev/services/versioning` |
| B1, B2 | DBOS: `docs.dbos.dev/python/tutorials/upgrading-workflows`, `…/workflow-tutorial` |
| G1 to G3 | Gerrit: `gerrit-review.googlesource.com/Documentation/config-labels.html`, `…/config-submit-requirements.html`, `…/user-search.html` |
| H1 | GitHub: `docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches` |
| H3 | GitHub: `docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews` |
| H4, H5 | GitHub: `docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets`, `…/about-rulesets` |
| L1, L2 | GitLab: `docs.gitlab.com/user/project/merge_requests/approvals/settings/`, `…/approvals/rules/` |
| P1, P2 | 21 CFR Part 11: `www.govinfo.gov/content/pkg/CFR-2024-title21-vol1/xml/CFR-2024-title21-vol1-part11.xml`; §11.10 at `www.law.cornell.edu/cfr/text/21/11.10` |

Not read: ISO 27001 and GxP document-control texts; how any of the products generates a diagram from its text
definition.

## 6. Candidates for decisions

Decided on 2026-12-22 by the orchestrator under the handle-open rule (threshold 70; the confidence is in brackets):
R1, R2, R3, R6 and R7, each applied to the page it names. The others rest on the owner's judgement, or on research
read through a summarising tool, and are put to the owner one at a time.

| # | Candidate | Why | Changes | State |
|---|---|---|---|---|
| R1 | A finding carries a stable code and a severity, and its wording is stated to be no contract | the validation call of Step Functions [A2] | 04C §1 (`Finding`) | decided (90) |
| R2 | An implementation of an atom or an action holds no state of its own, and the contract says so | the thread-safety warnings for singleton delegates [C3][F1] | 04C §4 | decided (92) |
| R3 | A dialect builder can replace one implementation by id, for tests | XState's `provide()` [X4] | 04C §4.5, beside T2 | decided (85) |
| R4 | A stated escape for a change that a map of state names cannot express, for example a second unit id beside the old one until its documents have left it | every product pins by default [C5][A5][R1][D2] | 03D §9 | decided by the owner, 2026-12-22: a second unit id beside the old one (03D §9) |
| R5 | A check of the open documents before a library or an Audit Notary release that changes a shipped or built unit | Camunda's validation per instance [C4][C6]; already listed as not designed | 03D §9, README | decided by the owner, 2026-12-22: Audit Notary checks at start, reports in the log and the administration view, and does not block (03D §9, 05A §3) |
| R6 | `normalise` follows a chain of migrations to its end; a frame whose caller state is no call state any more is `NO_MIGRATION` | skipped versions [T2]; scope rules [C6] | 03C §3.3 | decided (88) |
| R7 | Purity rules for the document actions beyond the clock: no static or environment read, no result that depends on the iteration order of an unordered collection; a test that runs every act twice | Durable Functions and Restate [D1][R1] | 03D §4, 05G §6 | decided (85) |
| R8 | State which parts of a document are content for the revision, tags and title included | Gerrit's and GitLab's grading of changes [G1][L1] | 03D §5 | decided by the owner, 2026-12-22: everything in the content paths counts, title and tags included, with no exempt field (03D §5) |
| R9 | The offer says when no eligible approver is left, and the Due list shows such a document | the deadlock every product answers with an override [G2][H1][L2] | 03D §3, §4; 05A §3 | declined by the owner, 2026-12-22: no signal and no override; the setup decides through the variant whether another person must approve (03D §3) |
| R10 | Whether a `changes` verdict needs the same reviewer's approval of the new revision before the finalize | GitHub [H1][H3] | 03D §3 | decided by the owner, 2026-12-22: unchanged; a content save lifts it, and any independent person may approve the new revision (03D §3) |
| R11 | Whether a verdict asks step-up | Part 11 §11.200; GitLab's re-authentication [P1][L1] | 03D §3 | decided by the owner, 2026-12-22: no step-up on a verdict now; a later argument of the unit can add it (03D §3, 02D §8) |
| R12 | Whether a finalized version keeps the reviewer's name readable after an erasure | Part 11 §11.50 [P1] against WFD-T7 | 03D §5, 05A §5 | decided by the owner, 2026-12-22: the rule stays; the pseudonym stops resolving, recorded as a known limit (03D §5, 05A §5) |
