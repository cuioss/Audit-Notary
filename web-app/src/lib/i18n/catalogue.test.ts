import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadMessages } from '../../test/catalogue-fixture';
import { LENSES } from '../routes';
import { DUE_KINDS } from '../api/types';
import { LOCALES } from './index';

/**
 * The catalogue (AUN-WEB-7): the languages are its files, both languages hold the same keys, no text
 * is empty, and every key the sources name exists.
 */
const en = loadMessages('en');
const de = loadMessages('de');
const SRC = path.resolve(__dirname, '../..');

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === 'main' || entry.name === 'test' ? [] : sources(full);
    return /\.(svelte|ts)$/.test(entry.name) && !entry.name.endsWith('.test.ts') ? [full] : [];
  });
}

const JAVA_MAIN = path.resolve(SRC, '../../audit-notary/src/main/java');

function javaSources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return javaSources(full);
    return entry.name.endsWith('.java') ? [full] : [];
  });
}

/**
 * The keys the app builds from a variable (a state, a kind, a code), by the prefix they share and the file that builds
 * them; a literal search cannot find them. Derived from the template strings of `src`; a key under no prefix and named
 * by no literal is an orphan.
 */
const DYNAMIC_PREFIXES: { prefix: string; site: string }[] = [
  { prefix: 'lens.', site: 'lib/stores/rail.ts' },
  { prefix: 'due.kind.', site: 'lib/views/DueView.svelte' },
  { prefix: 'due.group.', site: 'lib/views/DueView.svelte' },
  { prefix: 'workflow.', site: 'lib/views/documents/DocumentListColumn.svelte' },
  { prefix: 'history.', site: 'lib/samm/history.ts' },
  { prefix: 'documents.history.', site: 'lib/documents/history.ts' },
  { prefix: 'documents.revision.kind.', site: 'lib/documents/history.ts' },
  { prefix: 'documents.transition.no-right.', site: 'lib/views/documents/TransitionBar.svelte' },
  { prefix: 'catalogs.history.', site: 'lib/catalogs/catalogs.ts' },
  { prefix: 'catalogs.dimension.', site: 'lib/views/catalogs/ServiceNeeds.svelte' },
  { prefix: 'directory.persons.state.', site: 'lib/directory/directory.ts' },
  { prefix: 'import.step.', site: 'lib/views/directory/ImportView.svelte' },
  { prefix: 'import.unit.', site: 'lib/views/directory/ImportView.svelte' },
  { prefix: 'import.reason.', site: 'lib/directory/directory.ts' },
  { prefix: 'reports.threat.sort.', site: 'lib/views/reports/ThreatEvaluationTable.svelte' },
  { prefix: 'reports.threat.status.', site: 'lib/views/reports/ThreatEvaluationTable.svelte' },
  { prefix: 'incidents.clock.status.', site: 'lib/views/incidents/NotificationsTable.svelte' },
  { prefix: 'incidents.stage.status.', site: 'lib/incidents/model.ts' },
  { prefix: 'incidents.report.source.', site: 'lib/views/incidents/ReportPreview.svelte' },
  { prefix: 'incidents.report.language-name.', site: 'lib/views/incidents/ReportPreview.svelte' },
  { prefix: 'incidents.history.', site: 'lib/incidents/history.ts' },
  { prefix: 'incidents.span.', site: 'lib/incidents/model.ts' },
  { prefix: 'login-problem.reason.', site: 'lib/views/access/LoginProblemView.svelte' },
  { prefix: 'form.error.', site: 'lib/forms/fieldErrors.ts' },
  { prefix: 'samm.scope.lede.', site: 'lib/views/samm/ScopeSheet.svelte' },
  { prefix: 'samm.open.', site: 'lib/views/samm/ScopeListColumn.svelte' },
  { prefix: 'error.read.', site: 'lib/api/errors.ts' },
  { prefix: 'error.validation.', site: 'lib/views/WelcomeView.svelte' },
  { prefix: 'definition.language.', site: 'lib/views/categories/ActivationView.svelte' },
  { prefix: 'definition.origin.', site: 'lib/views/categories/CategoryEditorView.svelte' },
  { prefix: 'definition.place.', site: 'lib/categories/diff.ts' },
  { prefix: 'definition.file.', site: 'lib/categories/model.ts' },
  { prefix: 'definition.diff.', site: 'lib/categories/diff.ts' },
  { prefix: 'activation.report.', site: 'lib/views/categories/CompatibilityReport.svelte' },
  {
    prefix: 'configuration.start.',
    site: 'lib/views/configuration/ConfigurationStartNotice.svelte',
  },
  { prefix: 'configuration.head.reason.', site: 'lib/views/configuration/HeadNotice.svelte' },
  { prefix: 'configuration.history.', site: 'lib/views/configuration/ConfigurationHistory.svelte' },
  {
    prefix: 'configuration.repositories.state.',
    site: 'lib/views/configuration/RepositoryStates.svelte',
  },
  { prefix: 'isms.risk.row.', site: 'lib/views/isms/RiskListColumn.svelte' },
  { prefix: 'isms.new.origin.', site: 'lib/views/isms/RisksView.svelte' },
  // The texts of the categories, read by convention (`messageKey`, `categoryName`, `problemKey`); their shape is checked
  // by its own test.
  { prefix: 'category.', site: 'lib/forms/schema.ts' },
];

/** The sources of the app and of the server, read once for the file: two tests scan them. */
let read: { app: { file: string; text: string }[]; server: string[] } | undefined;

function readSources(): NonNullable<typeof read> {
  read ??= {
    app: sources(SRC).map((file) => ({ file, text: fs.readFileSync(file, 'utf8') })),
    server: javaSources(JAVA_MAIN).map((file) => fs.readFileSync(file, 'utf8')),
  };
  return read;
}

/** A text between two equal quotes that can be a key. The closing quote is not consumed: it may open the next one. */
const QUOTED = /(['"`])([A-Za-z0-9_.-]+)(?=\1)/g;
const KEY_SHAPE = /^[A-Za-z0-9_.-]+$/;

function isBuiltDynamically(key: string): boolean {
  return DYNAMIC_PREFIXES.some(({ prefix }) => key.startsWith(prefix));
}

const MESSAGES_DIR = path.resolve(__dirname, '../../main/resources/META-INF/audit-notary/messages');

describe('the message catalogue', () => {
  it('offers exactly the languages that have a catalogue file', () => {
    // The server serves every language with a file; the app's language list must name the same ones.
    const files = fs
      .readdirSync(MESSAGES_DIR)
      .flatMap((name) => /^messages_([a-z]{2})\.properties$/.exec(name)?.[1] ?? []);
    expect([...LOCALES].sort()).toEqual(files.sort());
  });

  it('holds the same keys in English and German', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
  });

  it('holds no empty text', () => {
    for (const [key, text] of [...Object.entries(en), ...Object.entries(de)]) {
      expect(text.trim(), key).not.toBe('');
    }
  });

  it('names no right by its technical name in a German text', () => {
    // The names of the rights (`edit`, `approve`) are mechanisms, never words of the screen: "das Recht edit" is a leak.
    const leaks = Object.entries(de)
      .filter(([, text]) => /\b(?:Recht|Rechts?)\s+(?:edit|approve|read)\b|\{right\}/.test(text))
      .map(([key]) => key);
    expect(leaks).toEqual([]);
  });

  it('names no right by its technical name, whatever the wording, in a German text', () => {
    const leaks = Object.entries(de)
      .filter(([, text]) => /\badminister-[a-z]+\b|\b(?:read|edit|approve)-right\b/.test(text))
      .map(([key]) => key);
    expect(leaks).toEqual([]);
  });

  it('names no mechanism in a German text: nothing says commit, token, MFA or step-up', () => {
    // Git's words (a signed entry of the history, a tag) and the ways of confirming are never the words of the screen.
    // "Tag" names a tag of a tag catalog (and is the German word for a day); a Git version is a "Version", never
    // "getaggt" and never a "Marke": no "Marke" or "Freigabemarke" comes back.
    const leaks = Object.entries(de)
      .filter(([, text]) => /\b(?:Commits?|getaggt|Token|MFA|Step-up|SHA)\b/.test(text))
      .map(([key]) => key);
    expect(leaks).toEqual([]);
    const marks = Object.entries(de)
      .filter(([, text]) => /[Mm]arken?\b/.test(text))
      .map(([key]) => key);
    expect(marks).toEqual([]);
  });

  it('calls a tag "das Tag" in German, for a person as for a document, never a Kennzeichnung', () => {
    // The owner's word (doc/concepts/terms.adoc, Tag): one word and one set of texts for persons and documents.
    const other = Object.entries(de)
      .filter(([, text]) => /Kennzeichn/i.test(text))
      .map(([key]) => key);
    expect(other).toEqual([]);
    // The neuter: no text of a tag says "der Tag", "einen Tag" or refers to it by "ihn".
    const tagKeys = Object.keys(de).filter((key) => /(^|\.)tags?(\.|-|$)/.test(key));
    expect(tagKeys.length).toBeGreaterThan(10);
    const masculine = tagKeys.filter((key) =>
      /\b(?:[Dd]er|[Dd]en|[Ee]inen|[Dd]iesen|[Kk]einen|[Jj]eden) Tag\b|\bihn\b/.test(de[key]),
    );
    expect(masculine).toEqual([]);
    // The filter and the refusals of a tag exist once, under keys that name neither persons nor documents.
    expect(Object.keys(de).filter((key) => /filter\.tags|\.tags\.error|form\.tag\.error/.test(key))).toEqual([]);
    for (const key of ['tags.filter.title', 'tags.filter.refused', 'form.error.tag-max-items']) {
      expect(de[key], key).toMatch(/\bTags?\b/);
    }
  });

  it('writes the German with typographic quotes and a closed ellipsis', () => {
    const strays = Object.entries(de)
      .filter(([, text]) => /"|\s…|\.\.\./.test(text))
      .map(([key]) => key);
    expect(strays).toEqual([]);
  });

  it('keeps the act of releasing as the plain verb on the release button', () => {
    expect(en['release.act']).toBe('Release');
    expect(de['release.act']).toBe('Freigeben');
  });

  it('holds every key the sources name literally', () => {
    const missing = new Set<string>();
    const KEY = /\$t\(\s*'([a-z0-9.-]+)'|(?:Key|titleKey|labelKey)\s*[:=]\s*'([a-z0-9.-]+)'/g;
    for (const { file, text } of readSources().app) {
      for (const match of text.matchAll(KEY)) {
        const key = match[1] ?? match[2];
        if (!Object.hasOwn(en, key)) missing.add(`${path.relative(SRC, file)}: ${key}`);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('holds the texts of every lens and kind the app builds keys for', () => {
    const built = [
      ...LENSES.flatMap((lens) => [`lens.${lens}`, `lens.${lens}.description`]),
      ...DUE_KINDS.map((kind) => `due.kind.${kind}`),
      'error.validation.REQUIRED',
      'error.validation.REFERENCE_NOT_FOUND',
    ];
    for (const key of built) {
      expect(Object.hasOwn(en, key), key).toBe(true);
    }
  });

  it('holds no key that nothing uses', () => {
    const used = new Set<string>();
    const orphans: string[] = [];
    const { app, server } = readSources();
    const text = [...app.map((source) => source.text), ...server].join('\n');
    // Every text the sources quote, collected in one pass; looking each key up in it replaces three scans of all the
    // sources per key. A key of another shape is looked for in the text itself.
    const quoted = new Set([...text.matchAll(QUOTED)].map((match) => `${match[1]}${match[2]}`));
    const named = (key: string) =>
      KEY_SHAPE.test(key)
        ? quoted.has(`'${key}`) || quoted.has(`"${key}`) || quoted.has(`\`${key}`)
        : text.includes(`'${key}'`) || text.includes(`"${key}"`) || text.includes(`\`${key}\``);
    for (const key of Object.keys(en)) {
      // A key is used when a source names it as a literal: `'key'`, `"key"` or a template without a placeholder.
      if (named(key)) {
        used.add(key);
      } else if (!isBuiltDynamically(key)) {
        orphans.push(key);
      }
    }
    expect(orphans).toEqual([]);
    expect(used.size).toBeGreaterThan(0);
  });

  it('keeps the list of dynamically built keys honest', () => {
    // Every entry names the file that builds the keys, the file must exist and name the prefix, and the prefix must
    // cover at least one key: an entry that no longer applies is removed instead of hiding an orphan.
    for (const { prefix, site } of DYNAMIC_PREFIXES) {
      const file = path.join(SRC, site);
      expect(fs.existsSync(file), `${site} exists`).toBe(true);
      expect(fs.readFileSync(file, 'utf8'), `${site} builds ${prefix}`).toContain(
        prefix.replace(/\.$/, ''),
      );
      expect(
        Object.keys(en).some((key) => key.startsWith(prefix)),
        `${prefix} covers a key`,
      ).toBe(true);
    }
    expect(
      new Set(DYNAMIC_PREFIXES.map(({ prefix }) => prefix)).size,
      'no prefix is listed twice',
    ).toBe(DYNAMIC_PREFIXES.length);
  });

  it('holds the texts of a category only under the keys the app looks them up by', () => {
    // `category.<category>.…` is read by convention (forms/texts.ts, documents/categories.ts, categories/problems.ts):
    // a key of any other shape is never read.
    const SHAPES = [
      /^category\.problem\.[a-z0-9-]+$/,
      /^category\.[a-z0-9-]+\.name$/,
      /^category\.[a-z0-9-]+\.transition\..+$/,
      /^category\.[a-z0-9-]+\.[a-z0-9-]+\.name$/,
      /^category\.[a-z0-9-]+\.[a-z0-9.-]+\.field\..+$/,
      /^category\.[a-z0-9-]+\.stage\.[a-z0-9-]+(?:\.guidance|\.when)?$/,
      /^category\.[a-z0-9-]+\.deadline\.[a-z0-9-]+(?:\.basis)?$/,
    ];
    const strays = Object.keys(en).filter(
      (key) => key.startsWith('category.') && !SHAPES.some((shape) => shape.test(key)),
    );
    expect(strays).toEqual([]);
  });
});
