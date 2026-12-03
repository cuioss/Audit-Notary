// @vitest-environment node
import path from 'node:path';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

/**
 * The guards of `.stylelintrc.json`, run by stylelint itself against the scenario each one exists for: a rule is proved by
 * the value it must reject and the value it must let pass, not by the text of its pattern.
 */

const WEB_APP = path.resolve(__dirname, '../..');

/**
 * @param css the rule to lint
 * @returns the names of the rules stylelint reports for it in a component of the kit
 */
async function reported(css: string): Promise<string[]> {
  const result = await stylelint.lint({
    code: css,
    codeFilename: path.join(WEB_APP, 'src/lib/components/GuardFixture.css'),
    configFile: path.join(WEB_APP, '.stylelintrc.json'),
  });
  return result.results.flatMap((entry) => entry.warnings.map((warning) => warning.rule));
}

const GUARD = 'declaration-property-value-disallowed-list';

describe('the guard against a transition of all properties', () => {
  it.each([
    '.a { transition: all 120ms; }',
    '.a { transition: 120ms all; }',
    '.a { transition: 120ms ease-in all; }',
    '.a { transition: opacity 120ms, all 200ms; }',
    '.a { transition: opacity 120ms, 200ms all; }',
    '.a { transition: var(--duration-fast) var(--ease-standard) all; }',
    '.a { transition: ALL 120ms; }',
    '.a { transition-property: all; }',
    '.a { transition-property: opacity, all; }',
  ])('rejects %s', async (css) => {
    expect(await reported(css)).toContain(GUARD);
  });

  it.each([
    '.a { transition: opacity 120ms; }',
    '.a { transition: background-color var(--duration-fast) var(--ease-standard), color 120ms; }',
    '.a { transition: transform var(--duration-fast) var(--ease-standard); }',
    '.a { transition-property: opacity, transform; }',
    '.a { transition: var(--all-motion); }',
  ])('lets %s pass', async (css) => {
    expect(await reported(css)).not.toContain(GUARD);
  });
});

describe('the guard against a focus that loses its outline', () => {
  it.each([
    '.a { outline: none; }',
    '.a { outline: NONE; }',
    '.a { outline: 0; }',
    '.a { outline: 0px; }',
    '.a { outline: 0rem; }',
    '.a { outline: 0em; }',
    '.a { outline: 0 solid; }',
    '.a { outline: 0px solid var(--color-brand); }',
    '.a { outline: solid 0px; }',
    '.a { outline: none 2px; }',
    '.a { outline: 2px none var(--color-brand); }',
    '.a { outline: 2px solid none; }',
    '.a { outline-style: none; }',
    '.a { outline-width: 0; }',
    '.a { outline-width: 0px; }',
    '.a { outline-width: 0rem; }',
    '.a { outline-width: 0em; }',
  ])('rejects %s', async (css) => {
    expect(await reported(css)).toContain(GUARD);
  });

  it.each([
    '.a { outline: 2px solid transparent; }',
    '.a { outline: 2px solid Highlight; }',
    '.a { outline: var(--focus-ring); }',
    '.a { outline: 10px solid transparent; }',
    '.a { outline: 0.5px solid transparent; }',
    '.a { outline-style: solid; }',
    '.a { outline-width: 2px; }',
    '.a { outline-width: 10px; }',
  ])('lets %s pass', async (css) => {
    expect(await reported(css)).not.toContain(GUARD);
  });
});
