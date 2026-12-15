envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:21:31Z

## Context

Retrospective of plan-20-leftovers (component: plan-marshall:manage-logging). During the retrospective, `manage-logging read --plan-id plan-20-leftovers --type work --phase 5-execute` returned 6-finalize entries: the latest entries of the log, whatever their phase. The script log for the same plan also records an argparse failure of `manage-logging read` during lessons-capture (2026-12-15T08:15:40Z).

## Observation

The phase filter on `read` does not narrow the result, so a reader that trusts it analyses the wrong phase. With a work log of 1414 entries, most of them one repeated build-server line, readers have to page through the file by hand. Lessons-capture failed on the read surface itself, and a later leaf reported it could not find a log line it needed.

## Proposal

Category: bug. Make `read --phase` filter on the entry's phase, or reject the flag when it cannot. Consider a content or level filter for the work log, so a retrospective or lessons-capture can find ERROR or WARNING lines without reading the whole log.
