/**
 * The served labels of a profile with every name marked, so that a test can tell the label the server serves for a value
 * from the text the catalogue holds for the same value: for most values the mock serves the words of the catalogue.
 */
import type { CategoryStates, LabelsAnswer } from '../api/types';
import { scenarioFetch } from './scenarioFetch';

/** What a marked name ends with. */
export const SERVED_MARK = ' (served)';

/**
 * @param element a module (`threat-models`, `isms`, `incident-reports`) or `directory`
 * @param profile the profile whose answer to take
 * @returns the answer of `GET /api/v1/labels/{element}` with {@link SERVED_MARK} after every name, in every language
 */
export async function markedLabels(element: string, profile = 'workshop'): Promise<LabelsAnswer> {
  const response = await scenarioFetch(profile).fetch(`/api/v1/labels/${element}`);
  const answer = (await response.json()) as LabelsAnswer;
  const labels = Object.fromEntries(
    Object.entries(answer.labels ?? {}).map(([field, descriptors]) => [
      field,
      descriptors.map((descriptor) => ({
        ...descriptor,
        name: Object.fromEntries(
          Object.entries(descriptor.name ?? {}).map(([lang, text]) => [lang, text + SERVED_MARK]),
        ),
      })),
    ]),
  );
  return { ...answer, labels };
}

/**
 * @param category a category whose document types have workflow states
 * @param profile the profile whose answer to take
 * @returns the answer of `GET /api/v1/categories/{category}/states` with {@link SERVED_MARK} after every name
 */
export async function markedStates(category: string, profile = 'workshop'): Promise<CategoryStates> {
  const response = await scenarioFetch(profile).fetch(`/api/v1/categories/${category}/states`);
  const answer = (await response.json()) as CategoryStates;
  return {
    ...answer,
    kinds: answer.kinds.map((kind) => ({
      ...kind,
      states: kind.states.map((state) => ({
        ...state,
        name: Object.fromEntries(
          Object.entries(state.name ?? {}).map(([lang, text]) => [lang, text + SERVED_MARK]),
        ),
      })),
    })),
  };
}
