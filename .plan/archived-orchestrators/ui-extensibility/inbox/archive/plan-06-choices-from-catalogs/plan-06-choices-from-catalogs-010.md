envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:48:23Z

## Candidate lesson: script failure plan-marshall:manage-architecture:architecture

**Context:** During the 6-finalize verification-feedback triage of the CodeRabbit comment (2026-12-21T08:35:53Z), the agent searched the inventory for the text `reporting-portal`.

**What happened:** The call `architecture --plan-id plan-06-choices-from-catalogs search --content --literal --pattern reporting-portal` was rejected by argparse (exit code 2). The log does not show which argument was rejected. The most likely causes are the `--literal` flag or the position of `--plan-id` before the verb.

**For future plans:** Take the flags for `architecture search --content` from the canonical invocation block in `manage-architecture/standards/client-api.md`, or run `--help` first. Do not add flags such as `--literal` from memory, and check whether `--plan-id` goes before or after the verb for this script.
