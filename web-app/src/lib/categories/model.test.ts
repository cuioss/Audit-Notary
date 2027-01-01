import { describe, expect, it } from 'vitest';
import type { Definition, DefinitionFile, Session } from '../api/types';
import {
  activateAddress,
  CATEGORY_ID,
  canAdminister,
  currentFile,
  editAddress,
  fileWords,
  isChangeable,
  parseSchema,
  previewKind,
  recipeName,
  textsOf,
  versionOfSummary,
} from './model';
import { ALEX_EXAMPLE } from '../test/personIds';

/**
 * What the pages of the category administration know (UC-KND-2 to UC-KND-4): who may see them, their addresses, the words of
 * a file and the file the editor shows.
 */
function session(...rights: { repository: string; actions: string[] }[]): Session {
  return {
    user: { pseudonym: ALEX_EXAMPLE, name: 'Alex Example' },
    rights: rights as Session['rights'],
    csrfToken: 't',
    firstLoginRequired: false,
  };
}

function file(path: string, type: DefinitionFile['type'], extra: Partial<DefinitionFile> = {}) {
  return { path, type, content: '', ...extra } as DefinitionFile;
}

const DEFINITION = {
  id: 'test-note',
  origin: 'custom',
  enabled: true,
  kinds: [{ id: 'note', repository: 'test-notes', enabled: true, requires: [], documents: 9 }],
  active: null,
  draft: null,
  history: [],
  files: [file('category.yaml', 'category'), file('note/schema.json', 'schema', { kind: 'note' })],
} satisfies Definition;

describe('who may see the definitions', () => {
  it('lets the two administrators of this section in, on the alias configuration only', () => {
    expect(
      canAdminister(session({ repository: 'configuration', actions: ['administer-categories'] })),
    ).toBe(true);
    expect(
      canAdminister(
        session({ repository: 'configuration', actions: ['administer-configuration'] }),
      ),
    ).toBe(true);
    expect(canAdminister(session({ repository: 'test-notes', actions: ['read', 'edit'] }))).toBe(
      false,
    );
    expect(
      canAdminister(session({ repository: 'directory', actions: ['administer-categories'] })),
    ).toBe(false);
    expect(canAdminister(null)).toBe(false);
  });
});

describe('the addresses', () => {
  it('writes the editor with the file as its query, and the review without one', () => {
    expect(editAddress('test-note')).toBe('/categories/test-note/edit');
    expect(editAddress('test-note', 'note/schema.json')).toBe(
      '/categories/test-note/edit?file=note%2Fschema.json',
    );
    expect(activateAddress('test-note')).toBe('/categories/test-note/activate');
  });

  it('holds the id of a category to the form the server checks', () => {
    for (const good of ['a', 'access-review', 'a1-b2', '9lives'])
      expect(CATEGORY_ID.test(good)).toBe(true);
    for (const bad of ['', '-a', 'A', 'a_b', 'a b', 'a'.repeat(65)])
      expect(CATEGORY_ID.test(bad)).toBe(false);
  });
});

describe('the file the editor shows', () => {
  it('is the one the address names, else the first', () => {
    const files = DEFINITION.files;
    expect(currentFile(files, 'note/schema.json')?.path).toBe('note/schema.json');
    expect(currentFile(files, 'nope.txt')?.path).toBe('category.yaml');
    expect(currentFile(files, undefined)?.path).toBe('category.yaml');
    expect(currentFile([], undefined)).toBeNull();
  });

  it('previews the document type of the file, else the first one of the category', () => {
    expect(previewKind(DEFINITION, DEFINITION.files[1])).toBe('note');
    expect(previewKind(DEFINITION, DEFINITION.files[0])).toBe('note');
    expect(previewKind(DEFINITION, null)).toBe('note');
    expect(previewKind({ ...DEFINITION, kinds: [] }, null)).toBeNull();
  });

  it('reads the text of every file by its path, and only a custom category as changeable', () => {
    expect(textsOf([file('a.txt', 'category', { content: 'x' })])).toEqual({ 'a.txt': 'x' });
    expect(isChangeable(DEFINITION)).toBe(true);
    expect(isChangeable({ ...DEFINITION, origin: 'delivered' })).toBe(false);
  });
});

describe('the words of a file', () => {
  const kind = (id: string) => `<${id}>`;
  const language = (code: string) => `[${code}]`;

  it('say what the file is for, never its format', () => {
    expect(fileWords(file('category.yaml', 'category'), kind, language)).toEqual({
      key: 'definition.file.category',
      params: {},
    });
    expect(fileWords(file('kinds.yaml', 'kinds'), kind, language).key).toBe(
      'definition.file.kinds',
    );
    expect(fileWords(file('note/schema.json', 'schema', { kind: 'note' }), kind, language)).toEqual(
      {
        key: 'definition.file.schema',
        params: { kind: '<note>' },
      },
    );
    expect(
      fileWords(file('note/workflow.yaml', 'workflow', { kind: 'note' }), kind, language).key,
    ).toBe('definition.file.workflow');
    expect(
      fileWords(file('note/template.adoc', 'template', { kind: 'note' }), kind, language).key,
    ).toBe('definition.file.template');
    expect(fileWords(file('recipes/stride.yaml', 'recipe'), kind, language)).toEqual({
      key: 'definition.file.recipe',
      params: { name: 'stride' },
    });
    expect(
      fileWords(file('messages_de.properties', 'messages', { language: 'de' }), kind, language),
    ).toEqual({
      key: 'definition.file.messages',
      params: { language: '[de]' },
    });
  });

  it('names a recipe by its file, with or without an extension', () => {
    expect(recipeName('recipes/quick-start.yaml')).toBe('quick-start');
    expect(recipeName('recipes/plain')).toBe('plain');
    expect(recipeName('.hidden')).toBe('.hidden');
  });
});

describe('the history of a category', () => {
  it('names the version an activation made, when the summary says one', () => {
    expect(versionOfSummary('Activated version 2')).toBe(2);
    expect(versionOfSummary('Activated')).toBeNull();
  });
});

describe('the form of a typed file of fields', () => {
  it('is built only from a text that reads and has properties', () => {
    expect(parseSchema('{"type":"object","properties":{"a":{"type":"string"}}}')).not.toBeNull();
    expect(parseSchema('{"type":"object"}')).toBeNull();
    expect(parseSchema('[1]')).toBeNull();
    expect(parseSchema('{ not json')).toBeNull();
    expect(parseSchema(undefined)).toBeNull();
  });
});
