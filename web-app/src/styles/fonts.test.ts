import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Inter and Source Serif 4, self-hosted (AUN-WEB-2): the variable `woff2` files and their licences ship from
 * `static/fonts/`.
 */
describe('self-hosted Inter', () => {
  const fontsDir = path.resolve(__dirname, '../../static/fonts');

  it('ships the variable woff2', () => {
    const font = fs.readFileSync(path.join(fontsDir, 'InterVariable.woff2'));

    expect(font.length).toBeGreaterThan(100_000);
    expect(font.subarray(0, 4).toString('latin1')).toBe('wOF2');
  });

  it('ships the SIL Open Font License beside it', () => {
    const licence = fs.readFileSync(path.join(fontsDir, 'OFL.txt'), 'utf8');

    expect(licence).toContain('SIL OPEN FONT LICENSE');
    expect(licence).toContain('The Inter Project Authors');
  });
});

describe('self-hosted Source Serif 4', () => {
  const fontsDir = path.resolve(__dirname, '../../static/fonts');

  it('ships the variable roman woff2', () => {
    const font = fs.readFileSync(path.join(fontsDir, 'SourceSerif4Variable-Roman.woff2'));

    expect(font.length).toBeGreaterThan(100_000);
    expect(font.subarray(0, 4).toString('latin1')).toBe('wOF2');
  });

  it('ships the SIL Open Font License beside it', () => {
    const licence = fs.readFileSync(path.join(fontsDir, 'SourceSerif4-OFL.txt'), 'utf8');

    expect(licence).toContain('SIL OPEN FONT LICENSE');
    expect(licence).toContain('Adobe');
  });

  it('is declared in base.css from the own origin', () => {
    const css = fs.readFileSync(path.resolve(__dirname, 'base.css'), 'utf8');

    expect(css).toContain("src: url('/fonts/SourceSerif4Variable-Roman.woff2') format('woff2')");
  });
});

/**
 * The metric-matched fallback faces: until a web font has loaded, a local system face drawn at the web font's
 * x-height and line metrics stands in, so the text does not jump when the web font swaps in.
 */
describe('fallback faces', () => {
  const base = fs.readFileSync(path.resolve(__dirname, 'base.css'), 'utf8');
  const tokens = fs.readFileSync(path.resolve(__dirname, 'tokens.css'), 'utf8');

  /** The declarations of the `@font-face` rule of the given family. */
  function face(family: string): Record<string, string> {
    const rule = [...base.matchAll(/@font-face\s*\{([^}]*)\}/g)]
      .map((match) => match[1])
      .find((body) => body.includes(`font-family: '${family}'`));
    expect(rule, family).toBeDefined();
    const declarations: Record<string, string> = {};
    for (const match of rule!.matchAll(/([a-z-]+):\s*([^;]+);/g)) {
      declarations[match[1]] = match[2].trim();
    }
    return declarations;
  }

  it.each([
    ['Inter Fallback', "local('Arial')"],
    ['Source Serif 4 Fallback', "local('Georgia')"],
  ])('declares %s over a local face with all four metric overrides', (family, source) => {
    const declarations = face(family);
    expect(declarations.src).toContain(source);
    expect(declarations.src).not.toContain('url(');
    for (const property of [
      'size-adjust',
      'ascent-override',
      'descent-override',
      'line-gap-override',
    ]) {
      expect(declarations[property], property).toMatch(/^\d+(\.\d+)?%$/);
    }
  });

  it('names each fallback right after its web font in the font stacks', () => {
    expect(tokens).toMatch(/--font-sans:\s*'Inter',\s*'Inter Fallback',/);
    expect(tokens).toMatch(/--font-serif:\s*'Source Serif 4',\s*'Source Serif 4 Fallback',/);
  });
});
