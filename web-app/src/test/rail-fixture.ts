import type { RailAnswer } from '../lib/api/types';
import { bodyOf, HANDLERS, loadScenario } from '../lib/test/scenarioFetch';

/**
 * The list of the rail as the mock answers it (`GET /api/v1/rail`) for the user of the profile `workshop`, read from the
 * mock's own data files, so that the unit tests and the end-to-end tests see the same entries. Production code never
 * imports this module.
 */

/** The user's rights in the profile `workshop`, who may read every element of the data files. */
const RIGHTS = loadScenario('workshop').rights as { repository: string; actions: string[] }[];

/**
 * @param file a data file of the rail below `scenarios/data/`
 * @param rights the rights of the user
 * @returns the answer of the request
 */
export async function railOf(file = 'rail.json', rights = RIGHTS): Promise<RailAnswer> {
  const handler = HANDLERS.get('rail');
  if (handler === undefined) throw new Error('the mock has no handler rail');
  const answer = handler({
    method: 'GET',
    bodyText: '',
    url: new URL('http://localhost/api/v1/rail'),
    data: bodyOf({ body_file: file }),
    captures: {},
    rights,
    answers: { read: () => undefined, paths: () => [] },
  } as unknown as Parameters<typeof handler>[0]);
  return (await answer.json()) as RailAnswer;
}
