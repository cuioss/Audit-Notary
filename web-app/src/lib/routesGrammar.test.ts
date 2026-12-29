import { describe, expect, it, vi } from 'vitest';

// A module and a document category with a grammar each: the grammars of the release are data the router compiles once.
vi.resetModules();
vi.doMock('./modules/grammars.json', () => ({
  default: {
    modules: {
      sample: [
        { route: 'sample', pattern: '/{module}' },
        { route: 'sample.new', pattern: '/{module}/part/new' },
        { route: 'sample.part', pattern: '/{module}/part/{part}', query: ['at'] },
      ],
    },
    category: [
      { route: 'held', pattern: '/{category}' },
      { route: 'held.document', pattern: '/{category}/{type}/{document}', query: ['at'] },
    ],
  },
}));

const { ROUTES, checkReturn, formatAddress, isAppAddress, parseAddress, routesUnder } =
  await import('./routes');

describe('the router with the grammar of a module and of a document category', () => {
  it('reads an address of a module by the grammar of that module, a word before a placeholder', () => {
    expect(parseAddress('/sample')).toEqual({ route: 'sample', params: { module: 'sample' } });
    expect(parseAddress('/sample/part/new')?.route).toBe('sample.new');
    expect(parseAddress('/sample/part/P-1', '?at=v2&kind=x')).toEqual({
      route: 'sample.part',
      params: { module: 'sample', part: 'P-1' },
      query: { at: 'v2' },
    });
    // The grammar of the module is the only one that reads its addresses: no document of a category stands there.
    expect(parseAddress('/sample/note/N-1')).toBeNull();
  });

  it('reads every other content element by the grammar of a document category', () => {
    expect(parseAddress('/notes')).toEqual({ route: 'held', params: { category: 'notes' } });
    expect(parseAddress('/notes/note/N-1')).toEqual({
      route: 'held.document',
      params: { category: 'notes', type: 'note', document: 'N-1' },
    });
    expect(parseAddress('/notes/note')).toBeNull();
  });

  it('lists the routes of a module under its id, beside the listed ones of a fixed lens', () => {
    expect(routesUnder('sample')).toEqual(['sample', 'sample.new', 'sample.part']);
    expect(routesUnder('catalogs').every((route) => route.startsWith('catalogs'))).toBe(true);
    expect(ROUTES).toEqual(expect.arrayContaining(['sample.part', 'held.document', 'catalogs']));
    expect(new Set(ROUTES).size).toBe(ROUTES.length);
  });

  it('writes what it reads, and refuses an address the parser would hand to another grammar', () => {
    const part = {
      route: 'sample.part',
      params: { module: 'sample', part: 'P-1' },
      query: { at: 'v2' },
    };
    expect(formatAddress(part)).toBe('/sample/part/P-1?at=v2');
    expect(parseAddress('/sample/part/P-1', '?at=v2')).toEqual(part);
    // The id of a module as the category, a reserved name and the segment of a fixed lens are other addresses.
    for (const category of ['sample', 'api', 'catalogs']) {
      expect(() => formatAddress({ route: 'held', params: { category } }), category).toThrow(
        /value refused by held/,
      );
    }
    // A value that is a word of the grammar is read by the address of that word.
    expect(() =>
      formatAddress({ route: 'sample.part', params: { module: 'sample', part: 'new' } }),
    ).toThrow(/value refused by sample.part/);
    expect(() =>
      formatAddress({ route: 'sample.part', params: { module: 'notes', part: 'P-1' } }),
    ).toThrow(/value refused by sample.part/);
  });

  it('tells an address a grammar reads from one that only has the form', () => {
    expect(isAppAddress('/sample/part/P-1?at=v2')).toBe(true);
    expect(isAppAddress('/notes/note/N-1')).toBe(true);
    expect(checkReturn('/sample/note/N-1')).toBe('/sample/note/N-1');
    expect(isAppAddress('/sample/note/N-1')).toBe(false);
  });
});
