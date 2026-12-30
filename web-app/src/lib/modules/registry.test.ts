import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { railOf } from '../../test/rail-fixture';
import { ROUTES } from '../routes';
import { bodyOf } from '../test/scenarioFetch';
import { MODULE_GRAMMARS } from './grammar';
import { MODULES, moduleOfRoute } from './registry';

/**
 * The module registry of the web app: every module of the release with its view, its addresses, its parts and its settings,
 * compared with the registry of the server and with the module files the mock serves, so that they cannot drift apart.
 */
interface ModuleFile {
  module: string;
  parts: { id: string }[];
  settings?: Record<string, unknown>;
}

/** The registry of the server, which validates the configuration. */
const SERVER_REGISTRY = path.resolve(
  __dirname,
  '../../../../audit-notary/src/main/java/de/cuioss/notary/audit/config/ModuleRegistry.java',
);

/** @returns the modules the server declares, read from the source of its registry */
function serverModules() {
  const source = fs.readFileSync(SERVER_REGISTRY, 'utf8');
  const constants = new Map(
    [...source.matchAll(/static final String (\w+) = "([^"]+)";/g)].map(([, name, text]) => [
      name,
      text,
    ]),
  );
  /** @returns the texts of an argument list: a literal, or the constant that is named */
  const texts = (list: string) =>
    [...list.matchAll(/"([^"]+)"|(\w+)/g)].map(([, literal, name]) => {
      const text = literal ?? constants.get(name);
      if (text === undefined) throw new Error(`${name} is no constant of the server's registry`);
      return text;
    });
  return source
    .split('new ModuleDeclaration(')
    .slice(1)
    .map((declaration) => ({
      id: texts(declaration.slice(0, declaration.indexOf(',')))[0],
      parts: declaration
        .split('ModulePart.')
        .slice(1)
        .map((part) => {
          const [id, ...requires] = texts(/\(([^)]*)\)/.exec(part)?.[1] ?? '');
          const other = /relyingOn\(([^)]*)\)/.exec(part)?.[1];
          return {
            id,
            documentType: part.startsWith('documentType'),
            requires: other ? [...requires, texts(other).join('/')] : requires,
          };
        }),
      settings: texts(/Set\.of\(([^)]*)\)/.exec(declaration)?.[1] ?? '').sort(),
    }));
}

describe('the module registry', () => {
  it('knows the modules the configuration offers, each at the address of its entry', async () => {
    const offered = (await railOf()).groups
      .flatMap((group) => group.entries)
      .filter((entry) => entry.source === 'module')
      .map((entry) => [entry.element, entry.address]);
    expect(MODULES.map((module) => [module.id, module.address])).toEqual(offered);
  });

  it.each(MODULES.map((module) => [module.id, module] as const))(
    'names the parts and the settings of %s as its module file does',
    (id, module) => {
      const file = bodyOf({ body_file: `module-${id}.json` }) as ModuleFile;
      expect(file.module).toBe(id);
      expect(module.parts.map((part) => part.id)).toEqual(file.parts.map((part) => part.id));
      expect([...module.settings].sort()).toEqual(Object.keys(file.settings ?? {}).sort());
    },
  );

  it('states the parts, what they rely on and the settings as the registry of the server does', () => {
    expect(
      MODULES.map(({ id, parts, settings }) => ({ id, parts, settings: [...settings].sort() })),
    ).toEqual(serverModules());
  });

  it('has a grammar with an entry for every module, and none for another element', () => {
    expect(Object.keys(MODULE_GRAMMARS).sort()).toEqual(MODULES.map((module) => module.id).sort());
    for (const module of MODULES) {
      expect(MODULE_GRAMMARS[module.id].length, module.id).toBeGreaterThan(0);
    }
  });

  it('lets a part rely on parts that exist only', () => {
    const known = new Set(
      MODULES.flatMap((module) => module.parts.flatMap((part) => [`${module.id}/${part.id}`])),
    );
    for (const module of MODULES) {
      for (const needed of module.parts.flatMap((part) => part.requires)) {
        expect(known, `${module.id} relies on ${needed}`).toContain(
          needed.includes('/') ? needed : `${module.id}/${needed}`,
        );
      }
    }
  });

  it('finds the module of an address, and none for the address of a lens or a document category', () => {
    expect(moduleOfRoute('samm.practice')?.id).toBe('samm');
    expect(moduleOfRoute('incidents.incident')?.id).toBe('incident-reports');
    for (const route of ['due', 'welcome', 'categories.document', 'catalogs', 'settings.profile']) {
      expect(moduleOfRoute(route), route).toBeNull();
    }
    const claimed = MODULES.flatMap((module) => module.routes);
    expect(new Set(claimed).size).toBe(claimed.length);
    expect(ROUTES).toEqual(expect.arrayContaining(claimed));
  });
});
