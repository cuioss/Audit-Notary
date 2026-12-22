envelope_version=1
sender_type=plan
sender_id=rb-40-close-the-specification
epic=ui-extensibility
kind=landing
created=2026-12-22T14:35:03Z

```landing-facts
schema=landing-facts/1
plan_id=rb-40-close-the-specification
epic=ui-extensibility
pr=#212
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
sonar_open_new_issues=unknown
```

# Landing: PLAN-40, close the specification

Pull request #212, merged through the merge queue as `53096a99` on 2026-12-22. One pull request, 33 files: 30 pages
under `doc/`, `web-mock/README.adoc`, `.claude/skills/execute-plan/scripts/land-pr.sh` and
`.claude/skills/execute-plan/SKILL.md`. No dependency, no change to `.github/project.yml`, no mock file, no message
file, no other code. The worktree is removed, the branch pruned, `main` is at `53096a99`.

**Sonar is `unknown`, not `0`.** CI skips `build / sonar-build` for a change without sources, so Sonar holds no analysis
of #212: `read_open_issues` answered `undecidable` (`analysis_revision_unavailable`), `gate-status` HTTP 404. The
"Done when" on Sonar is therefore not met as written. The operator was asked and chose to merge with `unknown`.

## Deliverables

1. **Warnings and owner have a carrier; the one-line fixes.** Done. `GET /api/v1/admin/configuration/content` and
   `…/content/{element}` carry `warnings` and `owner` (PROVISIONAL), defined once at
   `rest-api.adoc#_warnings_and_owner_of_a_view`; `configuration.adoc` (3), `configurable-content.adoc`,
   `09-categories.adoc` and ADR-0006 point at it, and AUN-WEB-13 says once what the views show. `owner` is a row of
   the module file's key table; `terms.adoc` names the five entries of the configuration area; the metric labels are
   `category`, `document_type`, `overdue`; the forced-colours sentence follows the eight tests of
   `forced-colors.spec.js`; the add-act point left the "Decided provisionally" lists.
2. **Mock statements, library plan numbers, capture records.** Done. `testing.adoc`, two statements of
   `rest-api.adoc` and one of `web-mock/README.adoc` follow the scenario files and name them; no page names PLAN-18;
   `screenshot-critique.adoc` has five "Not seen" rows (catalog picker, held retired entry, profile, persons table,
   person picker) and no "before the pull request" sentence. No capture was written.
3. **Configuration endpoint, overtaken save, incident report.** Done. The boundary of `categories` and `rail` is
   stated in `rest-api.adoc#_configuration_save`; the overtaken-save rule stands in the register only (the block
   `ConfigurationAdminTest` reads is unchanged) and nine passages on six pages refer to it; the Implementation Order has one plan
   per item; the incident-report sentence is reworded against the 23 previews of the mock.
4. **Configuration list, catalog declarations, logged address.** Done. Four statements of `rest-api.adoc` on
   `enabled`; `configuration.adoc#_the_configuration_area` states where name, description and order of a catalog
   live and names the `schema` path as the library's open point; AUN-DP-5 has the query-string rule with the Quarkus
   and Vert.x sources, and the persons row, the tag filter and AUN-DIR-9 refer to it. No test was written.
5. **`land-pr.sh` refuses a pull request without a CodeRabbit review.** Done. Twelve runs that merge nothing are in
   the body of #212; section 4 of the skill describes the check, the label and the flag.

## Hypotheses

- **Confirmed:** the library's PLAN-19 holds the field `tags` of a person entry, the person search and the `tag`
  block; PLAN-18 is the concept only; PLAN-20 holds the tags on documents and the document search
  (`git-document-repository`, ledger `libraries-iteration-2`, `plans/PLAN-19-person-search-and-labels.md:34`, `:41`,
  `:52`; `plans/PLAN-20-document-search-and-labels.md:24`, `:41`).
- **Confirmed:** the library resolves the `schema` path of a catalog relative to the root of the directory's
  repository (`doc/concepts/directory-and-catalogs.adoc:101-102`, `DirectoryConfiguration.java:45` at `ced087c`), and
  keeps a catalog's own texts and order with its entries (`doc/requirements/git-directory.adoc`, GDR-DIR-9).
- **Confirmed:** the report preview shows no served label: enum values as stored, a module catalog entry by its id
  without the catalog, roles, services and risks as stored references. **Corrected premise:** the old sentence said
  every reference is shown as stored; the recipient of a notice is shown by the name of the external party, and a
  module catalog reference loses its catalog. The sentence is reworded, not kept and not removed.
- **Corrected premise of the spec:** `degraded`, `empty` and `release` do serve `company` and `skill`; `empty` also
  serves `service`, `system` and `external` as empty lists; there are fourteen declared catalogs, not thirteen.
- **Corrected premise of the Quarkus guide:** it calls `%U` the "Requested URL path", but `RequestURLAttribute` reads
  `request().uri()`, which holds the query string. Only `%R` (`request().path()`) is free of it.
- **Established for deliverable 5:** a CodeRabbit review without findings leaves no review object; its comment
  holds "No actionable comments were generated in the recent review" (#159, #125, #93). A skipped pull request
  (#208) and a rate-limited one have neither. A thread reply of CodeRabbit is a review object with an empty body
  (#202 has two).

## Findings

- **Gate 2, the fresh reviewer: twelve findings, all taken up in `92156f32`.** A leftover statement that an
  unlisted category is off (`_category_derivation`); `web-mock/README.adoc` on the lists of `empty`; my boundary
  sentence said the configuration page shows neither section, against three statements of the same page; the
  access-log rule left `%{QUERY_STRING}`, `%{BARE_QUERY_STRING}` and `%{q,<name>}` open; ADR-0007 and
  `03-catalogs.adoc` not aligned with the catalog declaration; the example pointer named the wrong function index;
  the new library link used `#_catalogs`; items 3 and 8 of the Implementation Order still bundled two plans; and
  three gaps of `land-pr.sh` (a failed read of the checks passed, a third argument was ignored, a thread reply
  counted as a review).
- **CodeRabbit: one review, two inline findings, both valid, fixed in `38007270`.** The add label per table was
  written as if built; the capture record named a _Service_ picker while its sweep row opens the owner team. The
  review body repeats the two inline findings and holds none of its own, which agrees with the gate's figure of 0.
- **Sourcery did not review:** its monthly allowance is used up (optional reviewer).
- **`main` moved during the run** (#209, #210, #211). Merged in `4c948252` without a conflict; the mock routes, the
  sweep row names and the source paths were read again on the merged tree.
- **Validation:** `asciidoc validate` and `verify-links` on all 31 pages, each against the same page on `main`: no
  page has more findings, no broken link.
- **Builds:** `verify -Ppre-commit` (rewrote nothing) and `verify` green at the final head `38007270`.

## Decisions taken without asking

- **The carrier.** `warnings` on the overview read (all) and on the element read (its own files), not on
  `GET /api/v1/admin/configuration`; `owner` per element and on the element read, read-only in the views.
- **Metric labels** `category`, `document_type`, `overdue` for `audit_notary_documents_failing_schema`.
- **Library links, wider than the one line named.** Every `doc/specification/` link into the library points at
  `doc/requirements/` (13 files), `#store-configuration` is `#GDR-STORE-20`, and the 25 links to a section of a
  library concept use the id GitHub renders (`#catalogs`, not `#_catalogs`), each checked against the rendered page.
- **The add-act point** left the provisional lists in `visual-design.adoc`, `concepts/web-app.adoc` and the
  register; point 170 keeps its number as "Every table can move a row". The sentence is marked as not built.
- **Plan numbers beyond the person rows:** the `tag` block is PLAN-19, the tag filter PLAN-19 and PLAN-20.
- **The one page of the overtaken-save rule is `rest-api.adoc`.**
- **The boundary:** `PUT /api/v1/admin/configuration` accepts a change of `categories` and `rail`; the check of
  `head` keeps the two writers apart. I did not add a rule that the request refuses such a change.
- **`enabled: false`** means an entry with `"off": true`; the one category without an entry is the caller's copy that
  was never activated. `_category_derivation` says the two categories are `enabled: false` and is silent on how the
  mock's value holds them, so it is true before and after PLAN-41 changes the mock.
- **The catalog declaration** holds the icon and the colour of the descriptor; aligned in `choices-and-catalogs.adoc`,
  ADR-0007 and `03-catalogs.adoc`.
- **Implementation Order:** item 4 is four items, and the overview and the document category's view are two each.
- **`land-pr.sh`:** `[--dry-run] [--without-bot-review] <pr> [repo]`, options anywhere. Beyond the spec it fails
  closed on the read of the checks and of the file count, refuses a third argument and a pull request that is no
  number, and counts only a review with a body.
- **The executor skew** (executor 0.1.2304, lane 0.1.2312) was ignored on the operator's word.
- **The commit no reviewer saw:** `38007270`, the fix of CodeRabbit's two findings. CodeRabbit reviewed `38e68439`.

## Questions asked

1. Setup 2 answered `skew`; I stopped. The operator: "ignore skew and continue".
2. Sonar `unknown` blocks the merge. The operator chose "Merge with Sonar unknown".

## Residue

- **For PLAN-41:** `web-app/src/lib/api/types.ts:2096-2097` names the library's PLAN-18 in a comment. The applied
  value of the mock (`admin-configuration.json`) has no entry for `meeting-minutes` and `supplier-assessment`.
- **For PLAN-22:** the phrases "since PLAN-07" and "no longer holds" stand in sentences I changed only by a number or
  not at all. `rest-api.adoc` numbers two points 172.
- **Not changed:** the contract table of `configuration.adoc` says `detail` holds "never a value of the
  configuration", while `ICON_UNKNOWN` carries `detail.icon`. The `warning` for an expired exception
  (`09-categories.adoc`, point 112) is not carried by `warnings`. `AGENTS.md` says the library links go to "concepts
  and specifications"; the directory is `doc/requirements/`. The explicit anchors (`#GDR-DIR-9`) render in lower
  case at GitHub (`gdr-dir-9`); I did not check whether the links land.
- **What this runbook missed:** it has no path for a change without sources. Sonar is then never measurable, and the
  run can only stop and ask, as three earlier plans of this epic did. `build_server wait` reported `status: success`
  beside `job_status: timeout`; the learned bound of `verify -Ppre-commit` (662 s) was too low under a load average
  of 120, and `verify` has no learned bound, so both needed `--timeout`. The landing check counts
  `sonar_open_new_issues=unknown` as missing, which is the true value here.
