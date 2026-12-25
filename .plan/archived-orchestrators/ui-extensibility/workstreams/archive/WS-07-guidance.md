# WS-07: User guidance — tooltips, keyboard shortcuts, the signed-in user

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-07-guidance.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The app guides its user more: an accessible tooltip in the kit and tooltips where information is otherwise hidden (the
maturity seal first), a sensible set of keyboard shortcuts for the core interactions with one place that lists them,
and the user's name in the top bar leading to the user's own information. Closed when PLAN-11, PLAN-12 and PLAN-13 have
landed.

## Scope

- In scope: a `Tooltip` kit component and its use across the views; a shortcut registry, the shortcuts and their help;
  the top bar's user link; documentation, the design skill and tests.
- Out of scope: the save key and the dialog question (PLAN-01, which PLAN-12 builds on); the rail's tooltips from
  configured content (WS-03 uses this workstream's tooltip).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-11-tooltips-and-guidance | staged | Tooltip in the kit; the seal and the other places that hide information |
| PLAN-12-keyboard-shortcuts | staged | Assessment of the core interactions; sensible shortcuts; a help listing them |
| PLAN-13-user-name-links-profile | staged | The top bar's user name links to the user's own entry |

## Sequencing and Surface Notes

- PLAN-12 runs after PLAN-01 (the save key). PLAN-11 and PLAN-04 both add a kit component (`components.test.ts`, the
  design skill); PLAN-13 and PLAN-12 both touch the top bar — the gate pairs them by surface.
