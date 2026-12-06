envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=finding
created=2026-12-06T21:12:17Z

# Several "Add row" buttons on one page: schema tables pass no addLabel or rowName

- Screens: threat-models.model (Trust zones, Components, Data flows beside "Add a threat" and "Add a countermeasure"),
  settings.configuration and settings.configuration of a commit (8 tables), catalogs.new (3), isms.risk,
  isms.risks.new, isms.documents.new, isms.document (2 each), incidents.incident stage (2)
- Widths: 1440 and 390; themes: light and dark; languages: en ("Add row") and de ("Zeile hinzufuegen")
- File: `web-app/src/lib/forms/TableField.svelte`, lines 133-155 (the `DataTable` call); the props are declared in
  `web-app/src/lib/forms/DataTable.svelte`, lines 45-51
- Captures: `.plan/temp/screenshot-critique/shots/threat-models.model-1440-dark-de.png`,
  `shots/settings.configuration-1440-light-en.png`; data in `probe-dom-0.json`, `probe-dom-30.json`, `probe-dom-60.json`

Seen: every add button of a schema-driven table reads "Add row", with no aria-label and no description that names the
table, so a page with several tables offers several identical "Add row" acts (and, by the same call, "Edit row N" /
"Remove row N" for each table). `DataTable` documents `addLabel` "where the page holds more than one table" and
`rowName` "so that two tables on one page do not offer two Remove row 3"; `TableField` passes neither. The hand-built
tables of the threat model sheet (threats, countermeasures) do pass them and read "Add a threat" and "Add a
countermeasure".
