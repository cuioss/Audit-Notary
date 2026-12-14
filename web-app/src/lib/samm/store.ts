/**
 * The SAMM data of the views: the pinned models, the scopes and the assessments, read through the one client. A model
 * never changes once pinned, so it is kept for the visit; scopes and assessments are read fresh whenever a view asks,
 * so a save by another assessor is never hidden by a cache (AUN-WEB-5).
 *
 * A model is kept per version. The server answers the variant of the installation's content language, which the
 * interface language does not choose, so a change of the interface language reads no model again: the texts of the
 * model keep their language and are marked with it (`bindingLang`). The content language changes only with a
 * configuration that takes effect, so the shell forgets every model then (`clearModels`, called by `stores/app.ts` on
 * the event `configuration-applied`, and when the event stream is connected again after a break, because the event
 * may have been lost meanwhile and the stream carries no resume identifier), and the next view reads the model in the
 * content language in force.
 *
 * A view that holds a model already would keep showing it, so `clearModels` also raises {@link modelGeneration}. Every
 * holder of a `loadModel` result reads it in the effect that loads, so the effect runs again and replaces the model it
 * holds, without leaving the model out first: the sheet stays drawn and only the model texts change, so unsaved edits
 * (the scope, the draft of an assessment, the targets typed) are never touched.
 */
import { writable, type Readable } from 'svelte/store';
import { apiClient } from '../api/client';
import type { SammModel } from '../api/types';

const models = new Map<string, Promise<SammModel>>();
const generation = writable(0);

/**
 * The number of the generation of the models: it rises whenever every model is forgotten ({@link clearModels}), and
 * only then. A holder that reads it in its loading effect reads its model again when it changes.
 */
export const modelGeneration: Readable<number> = { subscribe: generation.subscribe };

/**
 * @param version a pinned model version
 * @returns the model, read once until a configuration takes effect
 */
export function loadModel(version: string): Promise<SammModel> {
  const kept = models.get(version);
  if (kept) {
    return kept;
  }
  const model = apiClient.getSammModel(version);
  models.set(version, model);
  // A failed read is forgotten so the next call retries, but only while the entry is still this read's: a
  // configuration that took effect meanwhile has emptied the cache and a newer read may hold the entry now.
  model.catch(() => {
    if (models.get(version) === model) {
      models.delete(version);
    }
  });
  return model;
}

/**
 * Forgets every model and raises {@link modelGeneration}, so the views that hold one read it again: after a
 * configuration took effect, whose content language may differ, after the event stream came back, and in tests.
 */
export function clearModels(): void {
  models.clear();
  generation.update((current) => current + 1);
}
