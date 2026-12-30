import type { RailAnswer } from '../lib/api/types';
import { DEFAULT_CONFIGURATION, recordedAnswer } from '../lib/test/scenarioFetch';

/**
 * The list of the rail as the application answers it (`GET /api/v1/rail`), read from the answers recorded from the test
 * server (`recorded/rail.json`), so that the unit tests and the end-to-end tests see the same entries. Production code
 * never imports this module.
 */

/**
 * @param configuration a configuration of the test server; another than the default is recorded for `workshop` only
 * @param profile the profile whose user asks: by default the one of `workshop`, who may read every element that is
 * switched on
 * @returns the answer of the request
 */
export function railOf(
  configuration = DEFAULT_CONFIGURATION,
  profile = 'workshop',
): Promise<RailAnswer> {
  return Promise.resolve(recordedAnswer('rail.json', configuration, profile) as RailAnswer);
}
