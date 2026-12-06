envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=finding
created=2026-12-06T21:12:16Z

# Focus ring cut off at the left edge of the first list column (UA-110)

- Screens: incidents.year, incidents.incident, isms.risks, isms.risk, isms.documents, categories.document,
  catalogs.catalog, catalogs.entry, samm.scope (rows of `web-e2e/tests/helpers/sweep-views.js`)
- Widths: 1440 and 1024 (at 390 no `.triage__column--list` is shown)
- Themes: light and dark; language: en (the ring geometry does not depend on the language)
- File: `web-app/src/lib/templates/TriagePage.svelte`, rule `.triage__column--list`, lines 209-216
- Captures: `.plan/temp/screenshot-critique/probes/focus-incidents.incident-1440-light.png`,
  `focus-catalogs.catalog-1024-light.png` (3x), `focus-catalogs.catalog-1024-dark.png`; data in `probe-focus.json`

Seen: the row links and acts of the first list column start at the column's left edge (offset 0). The focus ring is a
2 px outline at 2 px offset (or a 2+2 px box-shadow), so it reaches 4 px outside the control. The column sets `overflow-y: auto` (line 213), so `overflow-x` computes
`auto` as well, so the left 4 px of the ring are clipped; the crops show the ring with no left side.
Counts of controls within 4 px of the left edge: incidents.incident 7 of 9, catalogs.catalog 7 of 8, catalogs.entry
10 of 11, isms.risk 9 of 13, categories.document 10 of 13, isms.risks 6 of 7. The right side is not clipped
(`padding-inline-end` leaves 12 px). threat-models.service is not affected: its rows sit 16 px in.
The rule gives `padding-inline-start` only to `.triage__column--list + .triage__column--list`.
