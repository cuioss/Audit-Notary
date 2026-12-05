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
async function reported(
  css: string,
  file = 'src/lib/components/GuardFixture.css',
): Promise<string[]> {
  const result = await stylelint.lint({
    code: css,
    codeFilename: path.join(WEB_APP, file),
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
    '.a { outline: initial; }',
    '.a { outline: unset; }',
    '.a { outline: INITIAL; }',
    '.a { outline-style: hidden; }',
    '.a { outline-style: HIDDEN; }',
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
    '.a { outline-style: dotted; }',
    '.a { outline-width: 2px; }',
    '.a { outline-width: 10px; }',
  ])('lets %s pass', async (css) => {
    expect(await reported(css)).not.toContain(GUARD);
  });
});

describe('the bans of the kit', () => {
  it('rejects a colour mixed in a component, which only tokens.css may hold', async () => {
    expect(
      await reported('.a { color: color-mix(in srgb, var(--color-brand), transparent); }'),
    ).toContain('function-disallowed-list');
    expect(await reported('.a { color: var(--color-brand); }')).not.toContain(
      'function-disallowed-list',
    );
  });

  it('rejects a literal z-index and lets a layer token pass', async () => {
    expect(await reported('.a { z-index: 20; }')).toContain(GUARD);
    expect(await reported('.a { z-index: -1; }')).toContain(GUARD);
    expect(await reported('.a { z-index: var(--layer-bar); }')).not.toContain(GUARD);
  });

  it('rejects a font size in pixels and lets a size token pass', async () => {
    const UNIT = 'declaration-property-unit-disallowed-list';
    expect(await reported('.a { font-size: 11px; }')).toContain(UNIT);
    expect(await reported('.a { font-size: var(--text-2xs); }')).not.toContain(UNIT);
    expect(await reported('.a { font-size: 0.75rem; }')).not.toContain(UNIT);
  });

  it.each([
    'src/lib/views/GuardFixture.css',
    'src/lib/documents/GuardFixture.css',
    'src/lib/stepup/GuardFixture.css',
    'src/routes/GuardFixture.css',
  ])('applies to %s as well', async (file) => {
    expect(await reported('.a { font-size: 11px; }', file)).toContain(
      'declaration-property-unit-disallowed-list',
    );
    expect(await reported('.a { outline: none; }', file)).toContain(GUARD);
  });
});

describe('a disable comment', () => {
  it('must say why: one without a reason after -- is reported', async () => {
    const rules = await reported(
      '.a {\n  /* stylelint-disable-next-line color-named */\n  color: red;\n}',
    );
    expect(rules.some((rule) => /descriptionless/i.test(rule))).toBe(true);
  });

  it('with a reason silences its rule and is not reported', async () => {
    const rules = await reported(
      '.a {\n  /* stylelint-disable-next-line color-named -- a fixture */\n  color: red;\n}',
    );
    expect(rules).toEqual([]);
  });
});
