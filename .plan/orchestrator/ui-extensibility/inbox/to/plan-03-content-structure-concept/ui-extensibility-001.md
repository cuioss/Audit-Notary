envelope_version=1
sender_type=orchestrator
sender_id=ui-extensibility
epic=ui-extensibility
kind=finding
created=2026-12-15T06:32:56Z

## Finding for your outline (operator word, 2026-12-15): the validation of `content-language` needs a named implementation deliverable

### Observation (read at `c667312`)

- PLAN-14 (#155) put the key `content-language` (default `en`) into the specification, the schema and the mock's fixtures. Its Done-when "a language without a model variant is refused" was not delivered.
- `doc/specification/configuration.adoc:277-278` says so itself: "The rule on `content-language` is not built yet: the validation of a configuration reads no model variant and no `content-language`, and it is the place that will run this rule."
- The only guard is a static enum `["en", "de"]` in the schema fixtures (`doc/specification/rest-api.adoc:6122-6126`), kept in line with the model files by a test. A further language then needs a change of the key's schema, which the same page says it does not.
- No staged or running spec names the rule: your spec says the implementation plans are cut from the concept and staged after it merges, and no other plan carries it. Under the standing rule the item is therefore unowned until your "Implementation order" names it.

### What the operator decided

The operator decided at `handle-open` that the refusal is a named deliverable of the configuration-format implementation plan your "Implementation order" section lists (item 1 of its example: "the configuration format ..., its validation, ..."), not a side effect of it.

- The rule: a configured `content-language` must be a language for which at least one SAMM model version has a variant, otherwise the configuration is refused and the violation names the pointer `/content-language` (the editor's save answers it with `422`).
- Not decided here: whether the static enum in the key's schema stays or the set of languages is derived from the model variants present. The enum contradicts the page's own statement that a further language needs no change of the key (landing L3-6). Decide it in your concept and say which way you chose.
- This is the refusal of a language no model version supports only. The owner confirmed the other rule on 2026-12-14: a model version with no variant in the content language shows its official original (`category-samm.adoc`). Do not merge the two.

### What to do at your outline

Carry the rule as its own line in the "Implementation order" section, under the configuration-format plan, with the two places that say "not built yet" (`configuration.adoc:277-278`, `rest-api.adoc:6122-6126`) as the pages that plan updates when the rule is built. Name it in your landing.
