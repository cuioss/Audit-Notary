envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:12:42Z

Candidate lesson (source: Q-Gate 3-outline, finding 7d8d26, resolved taken_into_account).

The outline added a required member `leave(place)` to the web-app `FormContext` interface and stated that `SchemaForm.svelte` and `RowEditor.svelte` were the only providers. The scope-criterion validator found a third provider: `web-app/src/lib/views/documents/DiffValue.svelte` builds a `FormContext` object literal and calls `provideForm(context)`, so a new required member would have broken its type check. Fix applied by the operator: `leave` declared optional (`leave?`, like `holdDraft?`/`detailAt?`), callers use `form.leave?.(...)`; no view file changed; Risks section names all three providers.

Possible rule: before adding a required member to a shared context/interface, enumerate every implementer (object literals included, not only components named in the request), or add the member as optional.
