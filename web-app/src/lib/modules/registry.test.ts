import { describe, expect, it } from 'vitest';
import { railOf } from '../../test/rail-fixture';
import { ROUTES } from '../routes';
import { bodyOf } from '../test/scenarioFetch';
import { MODULES, moduleOfRoute } from './registry';

/**
 * The module registry of the web app: every module of the release with its view, its addresses, its parts and its settings,
 * compared with the module files the mock serves, so that the two cannot drift apart.
 */
interface ModuleFile {
  module: string;
  parts: { id: string }[];
  settings?: Record<string, unknown>;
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
