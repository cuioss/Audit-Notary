envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:47:47Z

# Candidate lesson: outline deliverable named a module that does not own its file or its verification command

Source: Q-Gate finding bd28cb (phase 3-outline, severity warning, resolution fixed).

## Observation

Deliverable 7 of the outline declared module `audit-notary-web-e2e-npm` for `web-e2e/tests/configuration.spec.js`.
`architecture which-module` resolves that file to `audit-notary-web-e2e-maven`, and the `e2e` canonical used in the
deliverable's Verification block is declared only on `audit-notary-web-e2e-maven` (the npm module offers install,
quality-gate, module-tests, verify). Task planning would have resolved the e2e command against a module that does
not have it.

## Fix applied in run

Deliverable 7 module set to `audit-notary-web-e2e-maven`; outline re-validated.

## Possible rule

When a directory is shared by two modules (here `web-e2e` is both an npm module and a Maven module), pick the
deliverable module with `architecture which-module --path` on the affected file AND check that the verification
canonical is declared on that module, instead of choosing by build tool name.
