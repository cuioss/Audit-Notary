import { describe, expect, it } from 'vitest';
import { schemaOf, useProfile } from './testkit';
import {
  catalogsOf,
  chooseKind,
  childNodes,
  childPointer,
  fieldNode,
  fieldPointers,
  getAt,
  isScalarKind,
  itemNode,
  jsonEqual,
  messageKey,
  pointerTokens,
  resolveRef,
  rootNode,
  schemaAt,
  setAt,
  tableColumns,
  tagFieldOf,
  toPointer,
  type FieldKind,
  type FieldNode,
  type JsonSchema,
} from './schema';

/** The keywords of a link field restricted to the catalogs named (GDR-FORMS-12). */
function linkTo(...catalogs: string[]): JsonSchema {
  return { format: 'gdr-link', 'gdr-catalogs': catalogs };
}

/** The component of every property of a schema, by pointer, as "Choosing the Component" picks it. */
function kinds(root: JsonSchema): Record<string, FieldKind> {
  const found: Record<string, FieldKind> = {};
  const visit = (node: FieldNode): void => {
    if (node.pointer !== '') found[node.pointer] = node.kind;
    if (node.kind === 'section') childNodes(node, root).forEach(visit);
    if (node.kind === 'table') {
      const item = itemNode(node, root);
      if (item.kind === 'section') {
        for (const child of childNodes(item, root)) {
          found[`${node.pointer}/*${child.pointer}`] = child.kind;
        }
      } else {
        found[`${node.pointer}/*`] = item.kind;
      }
    }
  };
  visit(rootNode(root));
  return found;
}

describe('the choice of the component (AUN-WEB-4, Choosing the Component)', () => {
  it('picks the component of every property of test-note', async () => {
    const kit = useProfile();
    const schema = await schemaOf(kit, 'test-note');
    expect(kinds(schema)).toEqual({
      '/title': 'text',
      '/noted': 'date-time',
      '/status': 'select',
      '/pinned': 'toggle',
      '/service': 'catalog',
      '/owner': 'person',
      // Rule 2: a list of tags and one tag are each one tag field, not a table and not the catalog picker.
      '/tags': 'tag',
      '/company': 'tag',
      '/related': 'docref',
      '/summary': 'text',
      '/body': 'asciidoc',
      '/actions': 'table',
      '/actions/*/what': 'text',
      '/actions/*/who': 'person',
      '/actions/*/due': 'date',
      '/actions/*/done': 'toggle',
    });
  });

  it('picks the component of every property of form-sections, with $ref, sections and plain data', async () => {
    const kit = useProfile();
    const schema = await schemaOf(kit, 'form-sections');
    expect(kinds(schema)).toEqual({
      '/name': 'text',
      '/created': 'date-time',
      '/origin': 'text',
      '/scope': 'section',
      '/scope/teams': 'table',
      '/scope/teams/*': 'catalog',
      '/scope/services': 'table',
      '/scope/services/*': 'catalog',
      '/scope/reviewers': 'table',
      '/scope/reviewers/*': 'person',
      '/scope/tags': 'table',
      '/scope/tags/*': 'text',
      '/scope/levels': 'table',
      '/scope/levels/*': 'select',
      '/scope/references': 'table',
      '/scope/references/*': 'docref',
      '/metrics': 'section',
      '/metrics/count': 'number',
      '/metrics/ratio': 'number',
      '/metrics/window': 'section',
      '/metrics/window/from': 'date',
      '/metrics/window/until': 'date',
      '/primary': 'section',
      '/primary/person': 'person',
      '/primary/channel': 'select',
      '/notes': 'asciidoc',
      '/rows': 'table',
      '/rows/*/label': 'text',
      '/rows/*/weight': 'number',
      // Rule 13: an array of scalars inside a row of a table is a table of one column.
      '/rows/*/attachments': 'table',
      '/variant': 'plain',
      '/matrix': 'plain',
    });
  });

  it('picks the component of every property of form-validation', async () => {
    const kit = useProfile();
    const schema = await schemaOf(kit, 'form-validation');
    expect(kinds(schema)).toMatchObject({
      '/code': 'text',
      '/severity': 'select',
      '/score': 'number',
      '/weight': 'number',
      '/opened': 'date-time',
      '/closed': 'date',
      '/acknowledged': 'toggle',
      '/link': 'docref',
      '/references': 'table',
      '/checks': 'table',
      '/checks/*/name': 'text',
      '/checks/*/passed': 'toggle',
    });
  });

  it('ignores a marker on a schema of another type, and takes the first rule that matches', () => {
    const root = {};
    expect(chooseKind({ type: 'number', ...linkTo('service') }, root)).toBe('number');
    expect(chooseKind({ type: 'integer', format: 'gdr-person' }, root)).toBe('number');
    expect(chooseKind({ type: 'boolean', 'x-asciidoc': true }, root)).toBe('toggle');
    // A gdr-link with gdr-catalogs and a gdr-person beat x-asciidoc, which beats a gdr-link without gdr-catalogs.
    expect(chooseKind({ type: 'string', ...linkTo('a'), 'x-asciidoc': true }, root)).toBe(
      'catalog',
    );
    expect(chooseKind({ type: 'string', format: 'gdr-person', 'x-asciidoc': true }, root)).toBe(
      'person',
    );
    expect(chooseKind({ type: 'string', 'x-asciidoc': true, format: 'gdr-link' }, root)).toBe(
      'asciidoc',
    );
    expect(chooseKind({ type: 'string', format: 'gdr-link' }, root)).toBe('docref');
    // An enum of strings, numbers and booleans is a select; one with another member is not.
    expect(chooseKind({ enum: [1, 'a', true] }, root)).toBe('select');
    expect(chooseKind({ type: 'string', enum: ['a', null] }, root)).toBe('text');
    expect(chooseKind({ type: 'object', properties: {} }, root)).toBe('plain');
    expect(chooseKind({ type: 'array', items: { type: 'array' } }, root)).toBe('plain');
    expect(chooseKind({ type: ['string', 'null'] }, root)).toBe('plain');
  });

  it('reads a person from the format gdr-person of a string or of the items of a list, and from nothing else', () => {
    const root = {};
    const person = { type: 'string', format: 'gdr-person' };
    const list = fieldNode(
      'by',
      '/by',
      ['by'],
      { type: 'array', items: person },
      root,
      false,
      false,
    );
    expect(chooseKind(person, root)).toBe('person');
    expect(list.kind).toBe('table');
    expect(itemNode(list, root).kind).toBe('person');
    // gdr-catalogs belongs to a link field, so it makes no catalog of a person.
    expect(chooseKind({ ...person, 'gdr-catalogs': ['team'] }, root)).toBe('person');
    // The form reads the format of a list on its items only.
    const onTheList = { type: 'array', format: 'gdr-person', items: { type: 'string' } };
    const texts = fieldNode('by', '/by', ['by'], onTheList, root, false, false);
    expect(itemNode(texts, root).kind).toBe('text');
    expect(chooseKind({ type: 'string', 'x-person': true }, root)).toBe('text');
  });

  it('shows an array of scalars in a row as a table of one column, an array of objects in a row as plain data, and reads a readOnly property by its kind', () => {
    const root = {};
    const list = { type: 'array', items: { type: 'string' } };
    expect(chooseKind(list, root, { inRow: true })).toBe('table');
    expect(chooseKind(list, root, { inRow: false })).toBe('table');
    const objects = {
      type: 'array',
      items: { type: 'object', properties: { a: { type: 'string' } } },
    };
    expect(chooseKind(objects, root, { inRow: true })).toBe('plain');
    expect(chooseKind(objects, root, { inRow: false })).toBe('table');
    // An array of arrays has no scalar item, in a row or outside one.
    expect(chooseKind({ type: 'array', items: { type: 'array' } }, root, { inRow: true })).toBe(
      'plain',
    );
    const node = fieldNode(
      'x',
      '/x',
      ['x'],
      { type: 'string', readOnly: true },
      root,
      false,
      false,
    );
    expect(node.kind).toBe('text');
    expect(node.readOnly).toBe(true);
  });

  it('shows the first four scalar properties as the columns, and one column for a scalar item', async () => {
    const kit = useProfile();
    const schema = await schemaOf(kit, 'test-note');
    const actions = childNodes(rootNode(schema), schema).find((node) => node.name === 'actions')!;
    expect(tableColumns(actions, schema).map((column) => column.pointer)).toEqual([
      '/what',
      '/who',
      '/due',
      '/done',
    ]);
    const wide: JsonSchema = {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              a: { type: 'string' },
              nested: { type: 'object', properties: { x: { type: 'string' } } },
              b: { type: 'string' },
              c: { type: 'string' },
              d: { type: 'string' },
              e: { type: 'string' },
            },
          },
        },
      },
    };
    const table = childNodes(rootNode(wide), wide)[0];
    expect(tableColumns(table, wide).map((column) => column.name)).toEqual(['a', 'b', 'c', 'd']);
    // A list of scalars in a row is a column of the row, shown as its entries.
    const listed: JsonSchema = {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              group: { type: 'string' },
              actions: { type: 'array', items: { type: 'string' } },
              extra: {
                type: 'array',
                items: { type: 'object', properties: { x: { type: 'string' } } },
              },
            },
          },
        },
      },
    };
    expect(
      tableColumns(childNodes(rootNode(listed), listed)[0], listed).map((column) => column.name),
    ).toEqual(['group', 'actions']);
    const tags = { ...table, schema: { type: 'array', items: { type: 'string' } } };
    expect(tableColumns(tags, wide)).toHaveLength(1);
  });
});

describe('$ref', () => {
  const root: JsonSchema = {
    $defs: {
      contact: { type: 'object', properties: { a: { type: 'string' } } },
      loop: { $ref: '#/$defs/loop' },
    },
    properties: { x: { $ref: '#/$defs/contact', readOnly: true } },
  };

  it('resolves a reference to a schema of the same file and keeps the keywords beside it', () => {
    const resolved = resolveRef({ $ref: '#/$defs/contact', readOnly: true }, root);
    expect(resolved).toMatchObject({ type: 'object', readOnly: true });
    expect(resolved.$ref).toBeUndefined();
  });

  it('leaves a reference to another file, to nothing, or in a cycle unresolved', () => {
    expect(resolveRef({ $ref: 'other.json#/x' }, root).$ref).toBe('other.json#/x');
    expect(resolveRef({ $ref: '#/$defs/missing' }, root).$ref).toBe('#/$defs/missing');
    expect(resolveRef({ $ref: '#/$defs/loop' }, root).$ref).toBe('#/$defs/loop');
    expect(resolveRef({ $ref: '#/$defs/100%' }, root).$ref).toBe('#/$defs/100%');
  });
});

describe('pointers and values', () => {
  it('reads and writes a value by its JSON Pointer without changing the original', () => {
    const value = { a: { b: [{ c: 1 }, { c: 2 }] }, 'x/y': 3, 'm~n': 4 };
    expect(getAt(value, '/a/b/1/c')).toBe(2);
    expect(getAt(value, '/x~1y')).toBe(3);
    expect(getAt(value, '/m~0n')).toBe(4);
    expect(getAt(value, '/a/b/9/c')).toBeUndefined();
    expect(getAt(value, '/a/b/x')).toBeUndefined();
    expect(getAt(value, '')).toBe(value);
    const changed = setAt(value, '/a/b/1/c', 5) as typeof value;
    expect(changed.a.b[1].c).toBe(5);
    expect(value.a.b[1].c).toBe(2);
    expect(setAt(value, '/a/b/0', undefined)).toMatchObject({ a: { b: [{ c: 2 }] } });
    expect(setAt(value, '/new/deep', 'x')).toMatchObject({ new: { deep: 'x' } });
    expect(setAt(undefined, '/a', 1)).toEqual({ a: 1 });
    expect('a' in (setAt({ a: 1 }, '/a', undefined) as object)).toBe(false);
    expect(setAt(1, '', 2)).toBe(2);
  });

  it('builds and splits pointers with the escapes of RFC 6901', () => {
    expect(pointerTokens('')).toEqual([]);
    expect(pointerTokens('/a~1b/c~0d')).toEqual(['a/b', 'c~d']);
    expect(toPointer(['a/b', 'c~d'])).toBe('/a~1b/c~0d');
    expect(childPointer('/rows', 2)).toBe('/rows/2');
    expect(childPointer('', 'x/y')).toBe('/x~1y');
  });

  it('compares JSON values deeply', () => {
    expect(jsonEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
    expect(jsonEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(jsonEqual([1, 2], [1])).toBe(false);
    expect(jsonEqual(null, {})).toBe(false);
  });

  it('names the label keys of a property without the indices of the arrays', () => {
    expect(messageKey('test-note', 'note', ['actions', 'what'])).toBe(
      'category.test-note.note.field.actions.what',
    );
    expect(messageKey('test-note', 'note', ['status'], 'option.agreed')).toBe(
      'category.test-note.note.field.status.option.agreed',
    );
  });

  it('lists the pointers that name a field, rows and their properties included', async () => {
    const kit = useProfile();
    const schema = await schemaOf(kit, 'test-note');
    const pointers = fieldPointers(schema, {
      actions: [{ what: 'x' }, { what: 'y' }],
    });
    expect(pointers).toContain('/title');
    expect(pointers).toContain('/actions');
    expect(pointers).toContain('/actions/1');
    expect(pointers).toContain('/actions/1/who');
    expect(pointers).not.toContain('/actions/2/what');
    const sections = await schemaOf(kit, 'form-sections');
    const scalar = fieldPointers(sections, { scope: { tags: ['a', 'b'] } });
    expect(scalar).toContain('/scope/tags/1');
    expect(scalar).toContain('/scope');
  });
});

describe('isScalarKind', () => {
  it('tells the kinds that hold one value from the structures and the plain data', () => {
    const scalars: FieldKind[] = [
      'catalog',
      'person',
      'asciidoc',
      'docref',
      'date-time',
      'date',
      'select',
      'toggle',
      'text',
      'number',
    ];
    // The tag field holds one tag or a list of them, so it is no scalar kind.
    const others: FieldKind[] = ['tag', 'section', 'table', 'plain'];
    expect(scalars.every((kind) => isScalarKind(kind))).toBe(true);
    expect(others.some((kind) => isScalarKind(kind))).toBe(false);
  });
});

describe('catalogsOf (gdr-catalogs beside the format gdr-link)', () => {
  it('reads the list of one catalog or of several, in the order of the schema', () => {
    expect(catalogsOf(linkTo('data-class'))).toEqual(['data-class']);
    expect(catalogsOf(linkTo('service', 'external'))).toEqual(['service', 'external']);
  });

  it.each([
    ['no keyword', {}],
    ['a text', { 'gdr-catalogs': 'service' }],
    ['a number', { 'gdr-catalogs': 7 }],
    ['an empty list', { 'gdr-catalogs': [] }],
    ['a name twice', { 'gdr-catalogs': ['service', 'external', 'service'] }],
    ['an entry that is no text', { 'gdr-catalogs': ['service', 3] }],
    ['an empty name', { 'gdr-catalogs': ['service', ''] }],
    ['a name of another form', { 'gdr-catalogs': ['Service'] }],
    ['the keyword of a tag field', { 'x-catalog': 'service' }],
    ['both keywords', { 'gdr-catalogs': ['service'], 'x-catalog': 'service' }],
  ])('finds no usable catalog for a link field with %s: the field picks a document', (_, named) => {
    const schema = { type: 'string', format: 'gdr-link', ...named };
    expect(catalogsOf(schema)).toEqual([]);
    expect(chooseKind(schema, {})).toBe('docref');
  });

  it('finds no usable catalog without the format gdr-link', () => {
    for (const format of [undefined, 'gdr-tag', 'uri']) {
      const schema = { type: 'string', format, 'gdr-catalogs': ['service'] };
      expect(catalogsOf(schema), String(format)).toEqual([]);
      expect(chooseKind(schema, {}), String(format)).toBe('text');
    }
  });

  it('chooses the catalog picker for a string with several catalogs, and a table for a list of them', () => {
    const root = {};
    const several = { type: 'string', ...linkTo('a', 'b') };
    expect(chooseKind(several, root)).toBe('catalog');
    expect(chooseKind({ type: 'array', items: several }, root)).toBe('table');
    expect(chooseKind({ ...several, type: 'number' }, root)).toBe('number');
  });
});

describe('rule 2, the tag field (format gdr-tag with x-catalog, PROVISIONAL)', () => {
  const ONE_TAG = { type: 'string', format: 'gdr-tag', 'x-catalog': 'topic' };

  it('chooses the tag field for one tag, before the catalog picker of rule 3', () => {
    const root = {};
    expect(chooseKind(ONE_TAG, root)).toBe('tag');
    // The same string without the format is a text: the format is what makes it a tag.
    expect(chooseKind({ type: 'string', 'x-catalog': 'topic' }, root)).toBe('text');
    expect(tagFieldOf(ONE_TAG, root)).toEqual({ catalog: 'topic', list: false });
  });

  it('chooses one tag field for a list of tags, before the table of rule 13, in a row as well', () => {
    const root = {};
    const list = { type: 'array', items: ONE_TAG };
    expect(chooseKind(list, root)).toBe('tag');
    expect(chooseKind(list, root, { inRow: true })).toBe('tag');
    // A list of links into a catalog is a table of the catalog picker.
    expect(chooseKind({ type: 'array', items: { type: 'string', ...linkTo('topic') } }, root)).toBe(
      'table',
    );
    expect(tagFieldOf(list, root)).toEqual({ catalog: 'topic', list: true });
  });

  it('follows a $ref to the item of a list of tags', () => {
    const root: JsonSchema = { $defs: { tag: ONE_TAG } };
    const list = { type: 'array', items: { $ref: '#/$defs/tag' } };
    expect(chooseKind(list, root)).toBe('tag');
    expect(tagFieldOf(list, root)).toEqual({ catalog: 'topic', list: true });
  });

  it('lets a gdr-tag without one tag catalog fall through to the rules after it', () => {
    const root = {};
    const bare = { type: 'string', format: 'gdr-tag' };
    expect(chooseKind(bare, root)).toBe('text');
    expect(chooseKind({ ...bare, 'x-catalog': '' }, root)).toBe('text');
    // A tag field names one tag catalog, and only a link field is a catalog picker.
    expect(chooseKind({ ...bare, 'x-catalog': ['topic', 'company'] }, root)).toBe('text');
    expect(chooseKind({ type: 'array', items: bare }, root)).toBe('table');
    expect(chooseKind({ type: 'integer', format: 'gdr-tag', 'x-catalog': 'topic' }, root)).toBe(
      'number',
    );
    expect(tagFieldOf(bare, root)).toBeNull();
    expect(tagFieldOf({ type: 'array', items: bare }, root)).toBeNull();
    expect(tagFieldOf({ type: 'array' }, root)).toBeNull();
  });

  it('gives a tag field no child pointers: an error at one tag stands at the field', async () => {
    const kit = useProfile();
    const schema = await schemaOf(kit, 'test-note');
    const pointers = fieldPointers(schema, {
      tags: ['catalogs/topic/retention', 'catalogs/topic/supplier'],
    });
    expect(pointers).toContain('/tags');
    expect(pointers).not.toContain('/tags/0');
  });
});

describe('the schema of the field a pointer names', () => {
  const tag: JsonSchema = { type: 'string', format: 'gdr-tag', 'x-catalog': 'topic' };
  const root: JsonSchema = {
    type: 'object',
    $defs: { tag },
    properties: {
      title: { type: 'string' },
      tags: { type: 'array', items: { $ref: '#/$defs/tag' } },
      findings: {
        type: 'array',
        items: { type: 'object', properties: { topic: { $ref: '#/$defs/tag' } } },
      },
    },
  };

  it('finds a property, an item of a list and a property of a row, each `$ref` followed', () => {
    expect(schemaAt(root, '')).toBe(root);
    expect(schemaAt(root, '/title')).toEqual({ type: 'string' });
    expect(schemaAt(root, '/tags/0')).toEqual(tag);
    expect(schemaAt(root, '/findings/2/topic')).toEqual(tag);
    const tags = schemaAt(root, '/tags');
    expect(tags && tagFieldOf(tags, root)).toEqual({ catalog: 'topic', list: true });
  });

  it('finds nothing where the schema declares no such field', () => {
    expect(schemaAt(root, '/nothing')).toBeNull();
    expect(schemaAt(root, '/title/0')).toBeNull();
    expect(schemaAt(root, '/tags/first')).toBeNull();
    expect(schemaAt({}, '/title')).toBeNull();
  });
});
