# 02P Requirements: pm-workflow on the core

What must hold for pm-workflow (pm-mcp-core) when it runs on `workflow-core`. "Must" throughout. pm gains no feature
by the move: its requirements say what stays as it is and under which conditions the move happens. How they are met
is 03P; what the core itself must do is 02C.

**Sources:**
- **owner**: the owner's decisions of 2026-12-22 (README; A1 to A3 are 03C §11).
- **pm**: pm-mcp-core as built, and its specification in `plan-marshall-documentation`.
- **new**: introduced here.

## 1. Behaviour that stays

| ID | Requirement | Source |
|---|---|---|
| WFP-1 | Every unit parses, verifies, prints and runs the same. The content of no unit changes. | owner (A2) |
| WFP-2 | The unit files are renamed from `.pmwf` to `.cwf` (WFC-D7). That is the one change to them: their content stays byte-identical. | owner, 2026-12-22 |
| WFP-3 | `status.json` keeps its format, byte for byte. A running plan resumes across the upgrade. | pm |
| WFP-4 | The generated diagrams stay byte-identical. | pm (the golden files) |

## 2. Modules and dependencies

| ID | Requirement | Source |
|---|---|---|
| WFP-5 | pm-workflow is the only module of pm that changes. pm-core, pm-runtime and the providers change no line and never see the core (B2). | owner (A1) |
| WFP-6 | pm-core keeps its SPI (`Primitive`, `PrimitiveRegistry` and the other types named in 03C §2) and `WorkflowStatus`. pm-workflow adapts them to the core's contracts (WFC-E4). | owner (A1) |
| WFP-7 | pm-workflow still depends on none of these: Quarkus, CDI, MCP libraries, JGit, a provider module. The core adds no such dependency (B1). | pm (the enforcer rules of the root `pom.xml`) |
| WFP-8 | The native image of `pm-mcpd` needs no registration for the core (B7). pm keeps registering its own records. | pm |

## 3. The dialect

| ID | Requirement | Source |
|---|---|---|
| WFP-9 | The plan dialect carries all of today's grammar: pm's words, its clauses, its state kinds as step kinds, its three guard keywords as atoms with a keyword alias. | owner (A2) |
| WFP-10 | Everything plan-specific stays in pm: the plan rules and compiled invariants, budgets, remediation, model waits, the pending condition, pause, phase, ids and the clock. | B8 |
| WFP-11 | pm receives the core's new behaviour (`offer`, guard reasons, the re-check, unit and version in the instance, migration at run time) and need not use it. | owner (A3) |

## 4. Conditions of the move

| ID | Requirement | Source |
|---|---|---|
| WFP-12 | The move is made directly, without a proof beforehand: the core is built in its own repository, a problem is fixed where it shows, and a dead end is reverted. pm-workflow deletes its moved code only when its tests are green on the core, so that the revert is dropping one dependency. | owner (Q18, 2026-12-22) |
| WFP-13 | pm's Artifact Flow specification is rewritten before the code is published as open source. | owner (Q14) |
| WFP-14 | pm's part of the move is scheduled by pm's orchestrator, in slices that declare their surface, because two running epics write into the same files. | pm (its standing rule R19) |

## 5. Where each requirement is met

| Requirements | Met in |
|---|---|
| WFP-1, -3, -4 | 03P §2 (the measure); 03C §10 |
| WFP-2 | 03P §1 |
| WFP-5, -6 | 03P §1; 03C §2 |
| WFP-7, -8 | 03P §2, §4; 03C §8 |
| WFP-9, -10 | 03P §1; 03C §4 |
| WFP-11 | 03C §11 (A3) |
| WFP-12 | 03P §3; 03C §11 |
| WFP-13 | 03P §3; 05C §3 |
| WFP-14 | 03P §4; 05C §4 |
