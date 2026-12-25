# Workflows: moved to `cuioss/cui-workflow`

The planning set that stood here (one workflow core for pm-workflow, git-document-repository and Audit Notary; the
shared viewer and editor; the technical base of the user interface) moved to the repository
[`cuioss/cui-workflow`](https://github.com/cuioss/cui-workflow) on 2026-12-22, as AsciiDoc. Start at its
`doc/README.adoc`. The pages as they last stood here are in the history of this directory (merge commit `67ff31ee`).

| Code | Was here | Is now, in `cui-workflow` |
|---|---|---|
| — | `README.md` | `doc/concepts/decisions.adoc`; the page index is `doc/README.adoc` |
| 01 | `01-current-state.md` | `doc/concepts/current-state.adoc` |
| 06 | `06-research-other-engines.md` | `doc/concepts/research-other-engines.adoc` |
| 07 | `07-current-state-ui.md` | `doc/concepts/current-state-ui.adoc` |
| 02C | `02-requirements/core.md` | `doc/requirements/workflow-core.adoc` |
| 02B | `02-requirements/ui-base.md` | `doc/requirements/ui-base.adoc` |
| 02U | `02-requirements/workflow-ui.md` | `doc/requirements/workflow-ui.adoc` |
| 02D | `02-requirements/documents.md` | `doc/clients/documents-requirements.adoc` |
| 02P | `02-requirements/pm.md` | `doc/clients/pm-requirements.adoc` |
| 03C | `03-specification/core.md` | `workflow-core/doc/design.adoc` |
| 04C | `04-technical-design/core.md` | `workflow-core/doc/types.adoc` |
| 03B | `03-specification/ui-base.md` | `ui/base/doc/design.adoc` |
| 04B | `04-technical-design/ui-base.md` | `ui/base/doc/types.adoc` |
| 03U | `03-specification/workflow-ui.md` | `ui/workflow/doc/design.adoc` |
| 04U | `04-technical-design/workflow-ui.md` | `ui/workflow/doc/types.adoc` |
| 03D | `03-specification/documents.md` | `doc/clients/documents-design.adoc` |
| 04D | `04-technical-design/documents.md` | `doc/clients/documents-types.adoc` |
| 03P | `03-specification/pm.md` | `doc/clients/pm-design.adoc` |
| 05C | `05-rollout/workflow-core.md` | `doc/development/rollout.adoc` |
| 05U | `05-rollout/ui.md` | `doc/development/rollout-ui.adoc` |
| 05G | `05-rollout/git-document-repository.md` | `doc/clients/rollout-git-document-repository.adoc` |
| 05A | `05-rollout/audit-notary.md` | `doc/clients/rollout-audit-notary.adoc` |

`RESULT-INV-01.md` in the parent directory cites pages of this set by their code; the table resolves them.
