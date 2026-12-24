envelope_version=1
sender_type=plan
sender_id=rb-22-no-change-history
epic=ui-extensibility
kind=landing
created=2026-12-24T11:34:32Z

```landing-facts
schema=landing-facts/1
plan_id=rb-22-no-change-history
epic=ui-extensibility
pr=#234
merge_state=merged
cleanup_owed=false
deliverables_total=5
deliverables_done=5
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=high
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=skipped, documentation only
```

# Landing: PLAN-22, no change history in the documents

Pull request [#234](https://github.com/cuioss/Audit-Notary/pull/234), merged through the merge queue as `31463abf`
(merge-group run `51569385390`, success). The worktree is removed, the branch `chore/22-no-change-history` is pruned
locally and at the remote, and `main` is at the merge commit. Executor `0.1.2304`, lane `0.1.2312`: a skew of the last
number by 8, within the allowed 10.

## Deliverables

One pull request, #234: 54 files, all `.adoc` or `.md`, 1757 insertions and 1705 deletions.

1. **ADRs.** The status line of ADR-0001 to ADR-0009 is the status word alone; ADR-0002 states its open condition in
   _Decision_. No record amends, corrects or supersedes another. ADR-0006 and ADR-0007 state the configuration area and
   the two writers as ADR-0008, AUN-CONF-5 and AUN-AUTH-5 do.
2. **Concepts.** State the design that holds. _Tag and Version_ of `choices-and-catalogs.adoc` states the rule alone;
   `visual-design.adoc` states the exception for an object the person may not read in the ISMS, risk and incident
   lenses.
3. **Specifications.** No identifier renumbered: no `AUN-`, `UC-` or `GDR-` id left a page; `rest-api.adoc` keeps its
   numbered points, its `[start=N]` markers, its request rows and its `SPECIFIED` and `PROVISIONAL` markers. AUN-WEB-12,
   its row _Search by tag_ and UC-DOC-11 say the same. AUN-DP-5 names the error handler of Quarkus with its citation.
4. **Use cases, development pages, READMEs.** State the current state; the table of `screenshot-critique.adoc` lists as
   not seen only the three parts that no section records.
5. **The rule.** One sentence in the conventions of `AGENTS.md`; the section _No History in the Documents_ of
   `doc/development/README.adoc` with what is history, what is not, the four pages that keep a dated fact and why, and
   one search. Run as written at the merge commit, the search returns 129 lines on 17 pages, each of a kind the
   section's table lists. No CI job.

Every "Done when" is met as written. The pull request body lists the evidence per condition and the rules restated per
page.

## Hypotheses

- *The other plans of the epic add more of the same to the pages they write*: confirmed. Counted before the first edit
  at `b3ba3a9b` over `doc`, `README.md` and the module READMEs: a plan id on 64 lines in 15 files, a decision letter on
  43 lines in 8 files, a date of the form `YYYY-MM-DD` on 493 lines in 40 files.

Premises corrected in the work:

- The spec gives 63 plan-id lines in 14 files at `9b8f34a0`; the scope of the "Done when" (`doc`, `README.md`, the
  module READMEs) held 64 in 15 at `b3ba3a9b`.
- The spec expects the citation "for the Quarkus version the repository resolves"; that version is 4.0.2.1
  (`version.quarkus` of `cui-quarkus-parent` 2.2.0), and the citation is `QuarkusErrorHandler.java` at that tag, lines
  174 to 179. ADR-0005 said "checked against Quarkus 3.40.1, the version of the build"; it now says only the version
  its claims were checked against.
- `doc/development/releasing.adoc`, `doc/development/screenshot-critique.adoc` and `doc/concepts/terms.adoc` return no
  line of the search; of the four pages that keep a dated fact, only `doc/concepts/brand.adoc` does (16 lines). The
  dates of the screenshot critique open table cells, which the date pattern does not take.
- `doc/concepts/configurable-content.adoc` said "Nothing on this page is built yet". The mock holds the module files,
  the key `rail` in its configuration data and serves `GET /api/v1/labels/{element}`, which the web app reads; the page
  says so.

## Findings

- **Tests read a documentation page.** Four tests of the mock (`ConfigurationAdminTest`, `DirectoryAndCatalogsTest`,
  `IncidentsTest`, `IsmsTest`) and two of the web app (`access/access.test.ts`, `directory/directory.test.ts`) read
  `doc/specification/rest-api.adoc` literally. The first run of the quality gate failed on
  `ConfigurationAdminTest.shouldStateTheRuleOfTheCategoryAdministrator`, which asserts the words "who saves as before"
  in `[#_the_head_of_main_for_a_view]`. The sentence stays as it was; the search does not look for it. Two more runs of
  the gate were green, the last at the head `f3294170` (1552 tests, nothing rewritten).
- **The review before the pull request** (a fresh agent with `persona-code-reviewer`) found 12 of 13 conditions met and
  one partly. Fixed before the pull request: an alternative of ADR-0006 that contradicted the two writers; "the later
  epic" and "plan" in ADR-0008; the retired word *delivered category* in `web-e2e/README.adoc` and
  `web-mock/README.adoc`; a quoted interface text that the sweep had paraphrased; the skill `/execute-plan`, which told
  its contract step to write "Decided provisionally with …".
- **CodeRabbit** reviewed `c7847a9f` on its own, with five inline comments and no finding in the review body. All five
  were valid and are fixed in `f3294170`, each answered and resolved: `configurable-content.adoc` named SAMM as the only
  module with binding texts, against the incident reports' own section; the gateway concept gave the key of the vault
  two rules; the README described the date pattern too narrowly; two bullets of the README described a measured
  workload as the current tests; a sentence of `web-app/README.adoc` on tooltips left out the tooltip of an anchor.
  Three of the five were introduced by the sweep's rewording into the present tense.
- **Sourcery** did not review: its monthly allowance for open-source lines is used up until 1 January 2027. It is
  optional.
- **Checks.** All passed at `f3294170`. CI skipped `build / sonar-build`, and every changed file ends in `.adoc` or
  `.md`: no Sonar analysis exists for this pull request.
- **Validation and links.** `doc/`: 86 errors before and after, 828 warnings before and 824 after, no page with more
  findings than before; links 2677 before and 2730 after, 0 broken both times. The five module READMEs are equal.
- **The run of `e2e-sweeps.yml` at the merge commit** (READMEs under `web-app`, `web-e2e` and `web-mock` are in the
  diff): push run `51569563348` at `31463abf`, read from the result file of each job. Sweeps: `passed`, 1300 of 1300,
  0 failed, 0 flaky, 0 skipped. Default target: `passed`, 1083 of 1083, 0 failed, 0 flaky, 0 skipped.

## Decisions taken without asking

- The sweep was delegated to six background agents by directory; I swept `doc/adr/` and `doc/README.adoc`, made the
  corrections the spec names, wrote the section and the search, and reconciled the wording between the agents.
- Every causal or temporal use of the words the search looks for is reworded on the swept pages, also where the use was
  harmless, so that the search needs no list of harmless lines. The pattern leaves out a word inside an identifier of
  the wire (`CHANGED_SINCE_REVIEW`, the mock state `category-changed-since-review`).
- The day of a measurement goes; the figure stays with its commit, its CI run, the machine and the load. No fifth page
  of exceptions was needed.
- ADR-0006 and ADR-0007 are updated in place to agree with ADR-0008 and the specification. The titles and file names of
  the records stay, because pages link to them; ADR-0006 is still titled "… written by the application". ADR-0008 and
  ADR-0009 stay *Proposed*.
- "Decided provisionally with <a step>" reads "Decided provisionally for <the subject>" in the register and on every
  page that names such a block. No anchor and no point number changed.
- `doc/resources/brand/image-provenance.adoc` loses `:revdate:` and `:revnumber:`: a revision stamp is history, and a
  fifth exception would have been the owner's decision.
- Outside the expected surface of the spec: `.claude/skills/execute-plan/SKILL.md` (two lines, the new wording of the
  blocks), `doc/UseCases.adoc` and `doc/resources/brand/image-provenance.adoc`.
- The gateway concept said the gateway "can rotate" the key of the vault on an updated launch, beside the requirement
  of new keys on every updated launch. It now states the requirement's rule. This touches the design of a proposed
  concept and is worth the owner's look.
- Wrong facts met on the way are corrected in the same pull request: the workflow pins of the development README (the
  version read, not "the one the workflow pins"); a sentence of the mock's README on the earliest due date; the stage
  of the credential helper in the gateway concept; the key `directory.persons.repository` in `directory.adoc`; the
  retired word *custom category*.
- The default end-to-end target was not built locally although `web-e2e/README.adoc` is in the diff: no test or script
  reads that file.
- Commits no reviewer saw: `f3294170`, the fixes of CodeRabbit's five comments. CodeRabbit is marked
  `review_complete_after_handling`, and its review of `c7847a9f` is on record.

## Questions asked

None.

## Residue

- **Code comments that cite the earlier wording of the register**, which a pull request of documents cannot change:
  "Decided provisionally with …" in `web-app/src/lib/api/types.ts:27`, `catalogs/catalogs.ts:25`,
  `forms/schema.ts:252`, `shell/ConfirmationNotice.svelte:9`, `views/catalogs/EntrySheet.svelte:56`,
  `views/samm/NewAssessmentSheet.svelte:36` and `views/samm/NewScopeSheet.svelte:34`; "part B of the lens" in
  `web-app/src/lib/incidents/model.ts:53,83` and `web-e2e/tests/incidents.spec.js:1541`. The point numbers they cite
  are unchanged.
- **Contradictions the agents saw and the run did not settle**, because each needs a decision or a check of its own:
  - `authentication.adoc`, AUN-AUTH-2, maps rights to repositories, while `configuration.adoc` grants them per content
    element; ADR-0008 lists the page among those that do not follow it yet.
  - `rest-api.adoc` names `directory.persons.repository` in the row of the code `REFERENCE_NOT_FOUND`, a key ADR-0008
    says does not exist.
  - `rest-api.adoc`, directory pages: "because the mock ignores `q`", while the mock's README says its handler filters
    by `q`.
  - `category-samm.adoc` (concept), _Repository Layout_, shows `samm.yaml` in the repository `samm-assessments`, while
    the specification places the pinned versions in `modules/samm.yaml`.
  - `doc/development/README.adoc` holds two listings of the end-to-end suite of different commits (`78206a0` with 26
    files, `c667312` with 28).
  - `09-categories.adoc`, _Open Points_ 1, 3 and 7, state a settled rule under that heading; the numbers are cited and
    cannot change.
  - ADR-0005's claims about Quarkus were checked against 3.40.1 and not again against 4.0.2.1.
- **The search has limits it states**: a date that opens a table cell, stands in a code span or is part of an address
  is not found, and it does not look for "replaces", "supersedes" or "as before". The review read for these by hand.
- **What this runbook missed**: see the lessons told to the user (tests that read a page; a diff that touches
  `web-e2e` only by its README; the run of `e2e-sweeps.yml` after a merge of READMEs).
