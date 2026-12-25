envelope_version=1
sender_type=plan
sender_id=samm-tailoring-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T16:02:18Z

component=documentation
category=bug

# Example ids attributed to an upstream model version must be checked against that model

## Context

Plan samm-tailoring-leftovers, PR #185. CodeRabbit inline review finding 3f6e6f on doc/concepts/configurable-content.adoc:448. Resolution: fixed by commit 85a165372ae0034c7b64f73d0d06c3cf9c7eacda.

## What went wrong

The page said the SAMM function ids in the module file example are those of the selected model version (upstream at tag v2.1.0). Upstream does not use readable ids: business_functions/Governance.yml at v2.1.0 carries id 102ad02df5dc4a8eb3837ef4ca2c1af4. The ids in the example (governance, sm) are the short ids of the mock model file, which the rest of the documentation already uses. A reader who joins the example to the declared upstream source by id would fail. Phase 2-refine source-premise verification checked 5 claims as valid but did not check this id claim against the upstream file.

## Proposed rule

When a page says an identifier comes from an external model or standard at a given version, open the upstream file at that tag and compare the identifier before writing the claim (AGENTS.md: every statement about an external product cites the source it was checked against). For SAMM, say whether an example uses the upstream GUIDs or the mock model file's short ids, and name the source.
