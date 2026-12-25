envelope_version=1
sender_type=plan
sender_id=rb-04-server-reads-the-configuration-format
epic=configurable-content-implementation
kind=landing
created=2026-12-25T14:24:49Z

# Landing: PLAN-04, the server reads and validates the content elements

```landing-facts
schema=landing-facts/1
plan_id=rb-04-server-reads-the-configuration-format
epic=configurable-content-implementation
pr=#246
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=8
review_body_findings_handled=8
sonar_open_new_issues=0
```

## Deliverables

All six landed in one pull request, #246, merge commit fd41d6e1 (final head 0274a499).

1. Module registry: `config/ModuleRegistry`, the one place the validation reads.
2. `categories` and `content-language`: `ContentReader`.
3. `rail`, module files, warnings: `ContentReader`, `ModuleFileReader`, `DescriptorReader`, `CategoryDefinitionReader`. `Violation` holds file, JSON Pointer, code and rule; WARN record 107 is in `LogMessages.adoc`.
4. Tests: `ContentRulesTest` has a case per rule with pointer and code; `ConfigurationAdminTest` and `SammModelVariantsTest` hold `en`, `de`.
5. Pages: the migration is named as the one open part of item 1, beside the mock's part (PLAN-05).
6. Metrics: `web/QueryFreeMetrics` cuts the tag `uri` at `?`; the rule is part of AUN-DP-5.

## Hypotheses

- Icon set without a copy that can drift: met with `icon-names.json` in the resources of `web-app`, which the server reads and `uiIcons.test.ts` compares with `ICON_URLS`. `ICON_UNKNOWN` is built.
- The YAML parser keeps what a pointer needs: confirmed.
- The metric leak: partly refuted. A 401 for an address with a resource (`/api/v1/due`) has its template by then and does not leak, nor does a 500 inside a resource. A 401 for an address without a resource does, and so do the 200 of a page, a reset request and the 500 of a route. Both kinds are tested; the leaking ones were seen to fail without the filter.

## Findings

- Evidence at 0274a499: `verify -Ppre-commit` green with no rewrite; native integration tests green (27, and the script on the invalid configuration); CI green; Sonar 0 open, coverage of new code 96.1 %.
- `e2e-sweeps.yml` on `main`, run 51793097037 at the merge commit fd41d6e1: default `passed` (1083 total, 1083 passed, 0 failed, 0 flaky, 0 skipped); sweeps `passed` (1300 total, 1300 passed, 0 failed, 0 flaky, 0 skipped).
- The new validation refused two examples of `configurable-content.adoc`: unquoted commas in a flow mapping. They are quoted now.
- Jackson reads `state: off` as a boolean, keeps the last of two equal keys and resolves an alias. `off` is read as text; the other two are refused.
- The Sonar analysis of the first head listed one finding (`java:S9068`), fixed.
- CodeRabbit: 2 inline threads and 8 findings in the review body, all answered. `review-gate` counted 0 body findings. Fixed: a function entry that is no mapping was skipped without a violation; an action with surrounding white space was accepted; the reserved ids outside the shell come from `canonical-addresses.json`; the README example was called the smallest policy. Answered without a change: symbolic links out of the directory, module ids written out in two fixtures, colours, generating the icon list, languages of the mock.
- Sourcery (optional) refused the size: 3,530 changed lines, its limit is 2,500.
- `LogMessages.adoc`: the missing row 106 and the stale template of 105 corrected.

## Decisions taken without asking

- Commits no reviewer saw: 336deb92 (the fixes of the review) and the merge 0274a499 (ledger files only). CodeRabbit is marked `review_complete_after_handling`; its review is of bacb8660.
- `main` had moved under `.plan/archived-orchestrators/` as well, which the runbook's exception for the ledger does not name, so it was merged and the gates ran again.
- No commit trailer and no attribution line: an instruction of the session replaced the trailer `resolve` names.
- Executor 0.1.2304 against lane 0.1.2312, within the allowed distance.
- Every violation carries a JSON Pointer and a code, the old rules included. The new codes are `PROVISIONAL` rows of the register.
- In _Implementation Order_, the defaults a module writes moved to the overview of content, and the schema files are no longer named a part of item 1.
- Another SAMM version than the two of the registry is refused as `ENUM`.

## Questions asked

None.

## Residue

- These codes have no `form.error.*` text in the web app, which then shows `form.error.invalid` (`fieldErrors.ts:115`): `UNKNOWN_PROPERTY`, `SYNTAX`, `CATEGORY_MISSING`, `UNKNOWN_MODULE`, `ID_PATTERN`, `RESERVED_ID`, `UNKNOWN_PART`, `PART_MISSING`, `PART_REQUIRED`, `ENTRY_MISSING`, `DUPLICATE_ENTRY`, `DUPLICATE_GROUP`, `ICON_UNKNOWN`, `FUNCTION_EMPTY`.
- `KIND_REQUIRED` is not built: the place of `requires` differs between the use case and the mock. The open rules are named in _State of the Bootstrap_.
- `persons.test.ts` ("takes at most 100 persons at once"), and once each a test of `configuration.test.ts` and `leave.test.ts`, passed their limit of 15 s on the loaded machine. This cost one gate run and one native run. CI passes them.
- Runbook: the ledger exception of gate 6 does not name `.plan/archived-orchestrators/`; the native target runs all of Vitest before it builds the image, so a slow web test ends it.
