import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadMessages, loadPropertiesFile } from '../../test/catalogue-fixture';
import { CATALOG_CATEGORY } from '../catalogs/catalogs';
import { CONFIGURATION_CATEGORY, CONFIGURATION_KIND } from '../configuration/model';
import { INCIDENT_CATEGORY, partKind } from '../incidents/model';
import { OWN_EDITOR_LISTS, THREAT_CATEGORY, THREAT_KIND } from '../threats/model';
import { SCENARIO_DIR } from '../test/scenarioFetch';
import {
  childNodes,
  itemNode,
  messageKey,
  rootNode,
  type FieldNode,
  type JsonSchema,
} from './schema';

/**
 * The add act of every table of a shipped category names the thing it adds (the owner's choice of 2026-12-22): each list
 * that a generated form shows as a table has its own words under `<label key>.add`, in both languages. The tables are
 * read from the schemas the mock serves, with the rules of the form kit. A table is a shipped one unless it belongs to a
 * fixture of the mock, whose label stands in the mock's own catalogue; some of those have words for the add act there
 * and the others show the pattern.
 */

const DATA = path.join(SCENARIO_DIR, 'data');

/** @returns the parsed JSON of a file of the mock's data */
function read(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));
}

/**
 * @param schema the schema of a file
 * @returns the paths of its tables, those inside the row of a table included
 */
function tablePaths(schema: JsonSchema): string[][] {
  const paths: string[][] = [];
  const visit = (node: FieldNode): void => {
    if (node.kind === 'table') {
      paths.push(node.path);
      const item = itemNode(node, schema);
      if (item.kind === 'section') childNodes(item, schema).forEach(visit);
    } else if (node.kind === 'section') {
      childNodes(node, schema).forEach(visit);
    }
  };
  childNodes(rootNode(schema), schema).forEach(visit);
  return paths;
}

/**
 * The label key a lens reads for a table. The incident form shows one part of the document at a time under the kind of
 * that part (`partKind`), and the threat model form shows the part `model` of the document.
 *
 * @param category the category id
 * @param kind the kind id
 * @param tablePath the path of the table in the schema of the kind
 * @returns the key of its label
 */
function labelKey(category: string, kind: string, tablePath: string[]): string {
  if (category === INCIDENT_CATEGORY) {
    return messageKey(category, partKind(tablePath[0]), tablePath.slice(1));
  }
  if (category === THREAT_CATEGORY && tablePath[0] === 'model') {
    return messageKey(category, kind, tablePath.slice(1));
  }
  return messageKey(category, kind, tablePath);
}

/** @returns the label key of every table of every schema the mock serves */
function tableKeys(): string[] {
  const keys: string[] = [];
  for (const file of fs.readdirSync(DATA).sort()) {
    if (/^catalog-schema-.+\.json$/.test(file)) {
      const { catalog, schema } = read(file) as { catalog: string; schema: JsonSchema };
      keys.push(...tablePaths(schema).map((at) => labelKey(CATALOG_CATEGORY, catalog, at)));
    } else if (/^categories-.+-schema\.json$/.test(file)) {
      const { category, kinds } = read(file) as {
        category: string;
        kinds: { id: string; schema: JsonSchema }[];
      };
      for (const kind of kinds) {
        keys.push(...tablePaths(kind.schema).map((at) => labelKey(category, kind.id, at)));
      }
    } else if (file === 'admin-configuration-schema.json') {
      const schema = read(file) as JsonSchema;
      keys.push(
        ...tablePaths(schema).map((at) => labelKey(CONFIGURATION_CATEGORY, CONFIGURATION_KIND, at)),
      );
    }
  }
  return keys;
}

/**
 * The lists of a threat model that the generated form does not draw: `ThreatModelSheet` takes them out of the form's
 * schema (`omitProperties`) and draws them with editors of their own, each with its own words for the add act. The
 * sheet and this test read the same declaration (`OWN_EDITOR_LISTS`). The lists inside their rows are drawn by the same
 * editors.
 */
const OWN_EDITORS: Record<string, string> = Object.fromEntries(
  Object.entries(OWN_EDITOR_LISTS).map(([list, act]) => [
    messageKey(THREAT_CATEGORY, THREAT_KIND, [list]),
    act,
  ]),
);

describe('the add act of the tables of the shipped categories', () => {
  const catalogue = { en: loadMessages('en'), de: loadMessages('de') };
  const fixtures = loadPropertiesFile(
    path.join(SCENARIO_DIR, 'messages', 'messages_en.properties'),
  );
  const labelled = tableKeys().filter((key) => !Object.hasOwn(fixtures, key));
  const shipped = labelled.filter(
    (key) => !Object.keys(OWN_EDITORS).some((own) => key === own || key.startsWith(`${own}.`)),
  );

  it.each(['en', 'de'] as const)(
    'finds the label of every table of a shipped category in %s, so that none is passed over',
    (lang) => {
      expect(Object.hasOwn(fixtures, 'category.test-note.note.field.actions')).toBe(true);
      expect(shipped.filter((key) => !catalogue[lang][key])).toEqual([]);
    },
  );

  it.each(['en', 'de'] as const)(
    'has words in %s for the two lists of a threat model that editors of their own draw',
    (lang) => {
      expect(labelled).toEqual(expect.arrayContaining(Object.keys(OWN_EDITORS)));
      for (const key of Object.values(OWN_EDITORS)) expect(catalogue[lang][key], key).toBeTruthy();
    },
  );

  it('finds the tables of the configuration, the catalogs, the incidents, the ISMS and the threat models', () => {
    // Not an exact count, which every new list would break: enough that the test cannot pass over nothing.
    expect(shipped.length).toBeGreaterThanOrEqual(45);
    for (const start of [
      'category.configuration.audit-notary.field.',
      'category.catalog.service.field.',
      'category.incident-reports.incident.response.field.',
      'category.isms.audit-report.field.',
      'category.threat-models.threat-model.field.',
    ]) {
      expect(
        shipped.some((key) => key.startsWith(start)),
        start,
      ).toBe(true);
    }
  });

  it.each(['en', 'de'] as const)(
    'gives every one of them its own words in %s, which are not the words for a row',
    (lang) => {
      const words = catalogue[lang];
      const missing = shipped.filter((key) => !words[`${key}.add`]);
      expect(missing).toEqual([]);
      const generic = shipped.filter((key) => words[`${key}.add`] === words['form.table.add']);
      expect(generic).toEqual([]);
    },
  );

  it('names what a sheet of a threat model adds in one form: every add act carries the article', () => {
    const acts = [
      ...Object.values(OWN_EDITORS),
      ...shipped
        .filter((key) => key.startsWith(`category.${THREAT_CATEGORY}.${THREAT_KIND}.field.`))
        .map((key) => `${key}.add`),
    ];
    // The two lists with editors of their own and the three tables of the generated form.
    expect(acts.length).toBeGreaterThanOrEqual(5);
    const without = acts.filter((key) => !/^Add an? \S/.test(catalogue.en[key] ?? ''));
    expect(without).toEqual([]);
  });

  it.each(['en', 'de'] as const)(
    'says in %s of no list of text entries that they are separated by commas: such a list takes one entry per item',
    (lang) => {
      // The help of a table whose rows are one text each; a single text field that takes commas has no such key.
      const helps = shipped.map((key) => `${key}.help`).filter((key) => catalogue[lang][key]);
      for (const key of [
        'category.isms.audit-report.field.findings.issues.help',
        'category.isms.management-review.field.decisions.issues.help',
        'category.isms.risk.field.issues.help',
      ]) {
        expect(helps, key).toContain(key);
      }
      const commas = helps.filter((key) => /\bcommas?\b|Komma/i.test(catalogue[lang][key]));
      expect(commas).toEqual([]);
    },
  );

  it('keeps no words of an add act for a list that is no table', () => {
    const tables = new Set(shipped.map((key) => `${key}.add`));
    const orphans = Object.keys(catalogue.en).filter(
      (key) => /^category\..+\.field\..+\.add$/.test(key) && !tables.has(key),
    );
    expect(orphans).toEqual([]);
  });
});
