import { describe, expect, it } from 'vitest';
import table from '../test/return-cases.json';
import { RETURN_FALLBACK, checkReturn } from './routes';

/**
 * The check of a login's `return` against the one table of cases its three readers share
 * (`src/test/return-cases.json`): this one, `ReturnAddresses` of the server and `CanonicalAddresses` of the mock accept
 * exactly the same addresses (doc/specification/web-app.adoc, AUN-WEB-3).
 */
describe('checkReturn against the shared table of cases', () => {
  const accepted = table.cases.filter((entry) => entry.accepted);
  const refused = table.cases.filter((entry) => !entry.accepted);

  it('holds cases of both kinds', () => {
    expect(accepted.length).toBeGreaterThan(10);
    expect(refused.length).toBeGreaterThan(10);
  });

  it.each(accepted)('accepts $return: $because', (entry) => {
    expect(checkReturn(entry.return)).toBe(entry.return);
  });

  it.each(refused)('refuses $return: $because', (entry) => {
    expect(checkReturn(entry.return)).toBe(RETURN_FALLBACK);
  });
});
