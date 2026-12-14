envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:34:50Z

component=plan-marshall:phase-3-outline
category=improvement
source_signal=qgate
source_record=5-execute qgate 1e171c (scope_creep_warning, accepted)

# Survey every consumer of a shared rule before the outline names its files

## Context

Plan plan-14-samm-model-in-german had an approved outline rule: every shared component that shows a model text carries `lang` on an inner element. The outline named only some of those components.

## What happened

The 5-execute scope-creep check flagged 30 files outside the declared scope. 12 of them were web-app shared components and views that show a model text (SheetHead, SeriesChart, GridTable, ReleaseFlow, DiffRecord, breadcrumb, TopBar, SinceList, SammTrendView, SammReleaseView, EvidenceEditor, SammView), found by the TASK-13 survey during execution. They were accepted because they follow the approved rule.

## Proposed rule

When an outline states a cross-cutting rule ("every component that shows X does Y"), run the consumer survey during outlining (content search for the data source or prop) and list every hit as an affected file, instead of naming examples and leaving the survey to execution.
