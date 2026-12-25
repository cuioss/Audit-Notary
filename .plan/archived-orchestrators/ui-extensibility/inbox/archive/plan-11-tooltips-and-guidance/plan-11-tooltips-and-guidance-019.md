envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:15:04Z

## Candidate lesson: test a new interactive kit component's combined states before the first push

- Source: plan-retrospective (aspects plan-efficiency, chat-history-analysis, request-result-alignment)
- Component: audit-notary-design (project skill), web-app kit components
- Category: improvement
- Confidence: high

### Context

The plan used 5.9M tokens (a floor: 1-init unmeasured, 6-finalize not yet closed) against a multi-module feature error
anchor of 2.5M, and 3h1m worked time against an anchor of 180 min. 6-finalize alone took 53% of the tokens. Three
CodeRabbit review rounds on PR #143 each found real interaction defects in the new Tooltip, the seal and SeriesChart
(per-target dismissal, pointer versus focus state, coincident points, height clamp, Escape inside a dialog, keyboard
trigger inside a row link, focus already present at attach, effect dependency on an anchor getter). Each round looped
back into 5-execute (TASK-10..16) and re-ran the full push, CI and review cycle.

### Root cause

The kit tests covered the single-state behaviour named in the outline (hover, focus, Escape, hoverable, placement) but not
the combined states and hosting contexts in which the component is used. Those defects surfaced only in review, after the
push, where each fix costs a whole finalize cycle.

### Proposed action

For a new interactive kit component, add to the design skill checklist an edge-case pass before the first push: each call
site opened by keyboard, pointer and focus together, nesting in dialogs and links, multiple targets, coincident targets,
small and zoomed viewports, and an element that is already focused when the component attaches. The individual defects
are already recorded by lessons-capture (inbox messages 04 to 13); this message is about where in the run they should have
been found.

### Evidence

- plan-efficiency: [BUDGET] error at 2.5M tokens and 180 min; dominant phase 6-finalize=3105649
- chat-history: three review rounds, 4 loop-backs from 6-finalize
- request-result-alignment: all fix tasks were for defects in deliverables 1 to 3
