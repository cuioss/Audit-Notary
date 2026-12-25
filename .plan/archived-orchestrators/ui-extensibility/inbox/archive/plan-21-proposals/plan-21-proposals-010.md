envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:24:03Z

component=doc-configuration
category=bug
source_signal=automated_review (remediated finding)
source_record=pr-comment 16c8d0, coderabbitai @ doc/specification/configuration.adoc:492, resolution fixed in 50f2ca78

# Severity change of ICON_UNKNOWN left the icon contract of the concept page stale

## Context

PLAN-21 made ICON_UNKNOWN a warning that refuses nothing. `doc/concepts/configurable-content.adoc` (Icons) still said validation refuses an unknown icon and that every rail entry has an icon.

## Fix

The concept page and `doc/concepts/visual-design.adoc` now follow the specification: the rail draws such an entry without an icon and the entry keeps its name and tooltip.

## Proposed rule

When a validation rule changes severity, search for the rule code and for the behaviour it guaranteed (here "every rail entry has an icon") in the concept pages, and define the fallback the relaxed rule now allows.
