# Landing Analysis: PLAN-22 — No change history in the documents

epic: ui-extensibility
workstream: WS-11
pr: #234, merged through the merge queue as `31463abf` on 2026-12-24 (10:52:04Z), 54 files, all `.adoc` or `.md`

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-fable-5-2`, effort high). Written by the
> `analyze` verb from the inbox message `rb-22-no-change-history-001.md`, checked against the merge commit, GitHub, CI and the
> spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The ADRs state the current rule only | shipped, with one gap (L1-1) | nine status lines hold the status word alone; no record amends another; ADR-0006 was rewritten to the configuration area and two pages still cite it for the old layout |
| 2. The concepts state the current design only | shipped | no plan id of the epic and no decision letter left; _Tag and Version_ and the exception in `visual-design.adoc` re-read |
| 3. The specifications state the current requirements only | shipped | the set of `AUN-`, `UC-` and `GDR-` ids is the same before and after; the same 214 distinct request lines in `rest-api.adoc`; AUN-DP-5 cites `QuarkusErrorHandler.java` at 4.0.2.1, read at that tag |
| 4. Use cases, development pages, READMEs | shipped | the two rows of `screenshot-critique.adoc` name the section that records them |
| 5. The rule is written down and checkable | shipped | `AGENTS.md`, _Conventions_; section _No History in the Documents_; its search, run at `31463abf`: 129 lines on 17 pages, as the landing says |

## Three-Layer Analysis

Two read-only `execution-context-level-5` leaves read every hunk of the 54 files (`doc/adr` and `doc/concepts`; the rest) without
the run's conclusions; the orchestrator re-read the findings below in the source. By reading only: no build, no test run.

**Verdict line.** No blocker, one major, nine minors. No requirement, field or status code was lost.

- **L1-1 (major, new).** ADR-0006 `:84` now states the configuration area, the target of ADR-0008 that is not built. Two pages still
  cite it for the layout the application follows today, "a repository of its own for the configuration":
  `configuration.adoc:27-28` and `data-protection-and-repository-layout.adoc:99-101`. The reader finds the opposite there, and
  ADR-0006 (Accepted) does not say that the area is unbuilt; ADR-0008 `:21` does. The Done-when "every ADR's rule agrees with the
  pages that state it" does not hold at this point.
- **L2-1 (minor; the leaf graded it major).** `configurable-content.adoc:27-30` says "Nothing else is built yet", but the Catalogs lens
  lists a module catalog read-only with its link (`EntryListColumn.svelte:127-135`) and the mock answers
  `configuration/history?element=samm` and `configuration/diff?…&element=samm` (`config-admin.json:282-324`). Lowered: the views these
  parts belong to are indeed not built.
- **L2-2 (minor).** `rest-api.adoc:4703-4704` says that the paths of AUN-IR-2 lie in the parts; AUN-IR-2 has them at the root of
  `document.yaml`, as point 1 of `[#_decided_incidents]` says. The sentence hides a difference the owner has not decided.
- **L2-3 (minor).** ADR-0006 `:146-148` says that a push by anyone else takes no effect; ADR-0007 says that such a change can take
  effect under the next valid signature. Older tension, sentence rewritten here.
- **L2-4 (minor).** The status lines of ADR-0008 and ADR-0009 lost "for the owner's review"; the records do not state the open
  condition, as Owner's Choices 2 asks and ADR-0002 does.
- **L2-5 (minor).** Two figures lost their context in `rest-api.adoc`: 347 tests (`:9311`, against 353 in
  `doc/development/README.adoc:940`), and 7.5 s as the present time of a test that draws other rows today (`:9301-9302`).
- **L2-6 (minor).** `doc/development/README.adoc:555` and `:401` name a limit of 20 s that no sentence explains; the limit is 15 s.
- **L2-7 (minor).** The gateway "can rotate" its key became "generates a new data key" (`local-mcp-gateway.adoc:250-251`). It agrees with
  the requirement of the same page; ADR-0002 `:29` still names the first launch alone. A design point the owner should see.
- **L2-8 (minor).** The reason of the save key is circular: `visual-design.adoc:812-813` and `:884-885` cite each other.
- **L2-9 (minor).** History the search does not find: `image-provenance.adoc:11-12` ("first drawn as a guinea pig"),
  `rest-api.adoc:6955` and `web-mock/README.adoc:2142` ("as before").
- Infos: `terms.adoc:276` leaves out the exception of its own row _kind_; one run lost its commit (`README.adoc:304`).

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec | documents only, one pull request, no dependency, no `project.yml` | conforms | the file list at GitHub |
| spec, `/land-spec` gate 5 | Sonar not owed when CI skipped the job for documents alone | conforms | `build / sonar-build` skipping; no other extension among the 54 files |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | one review (`c7847a9f`), 5 threads, 0 unresolved, each with a reply; the review body read by hand |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 5 of 5 |
| Run 51569563348 at `31463abf` | sweeps 1300 of 1300, default 1083 of 1083, no flaky test (both result files read) |
| Tokens | unknown |

- Outside the declared surface, named by the run: `.claude/skills/execute-plan/SKILL.md` (two lines), `doc/UseCases.adoc`,
  `doc/resources/brand/image-provenance.adoc`.
- `f3294170`, the fixes of CodeRabbit's five comments, was not reviewed; Sourcery's allowance is used up until 2027-01-01.

## Residue

The findings above; the contradictions the run named and did not settle (AUN-AUTH-2 maps rights to repositories;
`rest-api.adoc:6778` names the key `directory.persons.repository`, which ADR-0008 `:119-120` excludes; `samm.yaml` in the
concept against `modules/samm.yaml`; two listings of the end-to-end suite; `09-categories.adoc`, _Open Points_ 1, 3 and 7; ADR-0005
checked against Quarkus 3.40.1); comments in `web-app/src` and `web-e2e/tests` that cite the headings by their earlier words.

## Reconciliation Actions

- Row `queue/PLAN-22.json`: `staged` to `shipped`, stamped, archived with its spec; WS-11 closes. The queue is empty.
- `epic.md`: one Watch and two queue annotations relocated to `history.md`; one Open Defect (L1-1) and one Watch (the residue) added;
  three entries updated.
