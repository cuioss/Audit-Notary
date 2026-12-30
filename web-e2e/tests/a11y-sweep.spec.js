import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import {
  PHONE_VIEWPORT,
  expectKeyboardWalk,
  expectNoSeriousViolations,
  expectNoSidewaysScroll,
  focusHolder,
  motionOnPage,
  settle,
  smallTargets,
  walkWithTab,
} from './helpers/a11y.js';
import { NOTES, field, noteAddress } from './helpers/documents.js';
import { pinClock } from './helpers/incidents.js';
import { useScenario } from './helpers/mock.js';
import { OUTSIDE_VIEWS, SHELL_VIEWS, controlOf } from './helpers/sweep-views.js';
import { PAYMENTS, PAYMENTS_2026_Q4 } from './helpers/samm-ids.js';

/**
 * The accessibility sweep (plan step 11, AUN-WEB-2): every canonical address, those `canonical-addresses.json` lists and
 * those of the grammars of the content elements (`web-app/src/lib/modules/grammars.json`), in the states of
 * `helpers/sweep-views.js`, goes through the same five passes, driven by one table:
 *
 * - axe (WCAG 2.1 A and AA) in the light and the dark theme, in English and in German,
 * - the keyboard: a visit leaves the focus nowhere, and every control is reached by Tab, in the order of the document, with a
 *   visible focus ring,
 * - reduced motion: nothing runs, nothing is declared with a duration, nothing scrolls smoothly,
 * - the phone, 390 px wide: nothing scrolls sideways, every control is a target of 44 px, and axe passes,
 * - the dialogs: they hold the focus, Escape closes them, and the focus goes back to what opened them.
 *
 * The person picker is checked in one state no address shows, its list open, in a form and in the row editor dialog of a
 * note: axe in both themes and both languages, and the keys of the list, Escape closing the list before the dialog.
 *
 * The passes of the other specs (`theme-readability.spec.js`, `mobile.spec.js`) go deeper into the states of one view; this
 * one makes sure that no view is left out.
 */

const CANONICAL = JSON.parse(
  readFileSync(
    fileURLToPath(
      new URL(
        '../../web-app/src/main/resources/META-INF/audit-notary/canonical-addresses.json',
        import.meta.url,
      ),
    ),
    'utf8',
  ),
);

/** The address grammars of the content elements: those of the modules and the generic one of a document category. */
const GRAMMARS = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../../web-app/src/lib/modules/grammars.json', import.meta.url)),
    'utf8',
  ),
);

/** The route ids the grammars name, those of every module and of a document category. */
const GRAMMAR_ROUTES = [...Object.values(GRAMMARS.modules).flat(), ...GRAMMARS.category].map(
  ({ route }) => route,
);

/**
 * @returns the route id of an address of the one form `/<element>/<type>/<id>`, read as the router reads it: the first
 * segment is no segment of a listed address and none the rule reserves, and the first pattern of the element's grammar
 * that matches names the route; null for a path outside the form or one no pattern matches
 */
function routeOfForm(path) {
  const rule = CANONICAL.rule;
  const element = path.split('/')[1] ?? '';
  const taken = new Set([
    ...rule.reserved,
    ...[...CANONICAL.addresses, ...CANONICAL.outsideShell].map(
      ({ pattern }) => pattern.split('/')[1] ?? '',
    ),
  ]);
  if (taken.has(element)) return null;
  const grammar = GRAMMARS.modules[element] ?? GRAMMARS.category;
  for (const { route, pattern } of grammar) {
    const source = pattern
      .split('/')
      .slice(1)
      .map((segment, index) => {
        if (!segment.startsWith('{')) return `/${segment}`;
        if (index === 0) return `/(?:${CANONICAL.segment})`;
        return segment === '{type}' ? `/(?:${rule.type})` : `/(?:${rule.id})`;
      })
      .join('');
    // The patterns come from the bundled files, not from input.
    // eslint-disable-next-line security/detect-non-literal-regexp
    if (new RegExp(`^${source}$`).test(path)) return route;
  }
  return null;
}

/** @returns the route ids of a section of the file with the expression of their pattern, in file order */
function compile(section) {
  return CANONICAL[section].map(({ route, pattern }) => {
    const source = pattern.replace(
      /\{([a-z]+)\}/g,
      (_, name) => `(${CANONICAL.params[name] ?? CANONICAL.segment})`,
    );
    // The patterns come from the bundled file, not from input.
    // eslint-disable-next-line security/detect-non-literal-regexp
    return { route, expression: new RegExp(`^${source}$`) };
  });
}

/** @returns the route id the address belongs to, the first match of the file as the router has it, or null */
function routeOf(address, section = 'addresses') {
  const path = address.split('?')[0];
  const listed = compile(section).find(({ expression }) => expression.test(path))?.route ?? null;
  return listed === null && section === 'addresses' ? routeOfForm(path) : listed;
}

/** The rows of the table with their section: the shell and the pages outside it. */
const ROWS = [
  ...SHELL_VIEWS.map((row) => ({ row, outside: false })),
  ...OUTSIDE_VIEWS.map((row) => ({ row, outside: true })),
];

const THEMES = ['light', 'dark'];
const LANGUAGES = ['en', 'de'];

/**
 * Opens a row: the profile of the mock, the clock pinned (the deadlines of the pages read it), the sign-in at the mock and
 * the page at its address, drawn.
 */
async function openRow(
  page,
  request,
  { row: [, , scenario, address, view, ready, reveal, before], outside },
) {
  await useScenario(request, scenario);
  await pinClock(page);
  await before?.(page);
  if (outside) {
    await page.goto(address);
  } else {
    const returnTo = address === '/no/such/view/at/all' ? '/' : address;
    await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(returnTo)}`);
    await expect(page).toHaveURL(returnTo);
    if (returnTo !== address) await page.goto(address);
  }
  await settle(page, view, ready);
  await reveal?.(page);
}

/** Chooses the theme and the language of the browser and draws the page again. */
async function choose(page, view, ready, theme, language, reveal) {
  await page.evaluate(
    ([chosenTheme, chosenLanguage]) => {
      window.localStorage.setItem('audit_notary_theme', chosenTheme);
      window.localStorage.setItem('audit_notary_locale', chosenLanguage);
    },
    [theme, language],
  );
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('html')).toHaveAttribute('lang', language);
  await settle(page, view, ready);
  await reveal?.(page);
}

test.describe('the table', () => {
  test('names a row for every canonical address, and each row is at its route', () => {
    const covered = new Set(ROWS.filter(({ outside }) => !outside).map(({ row }) => row[1]));
    const missing = [...CANONICAL.addresses.map(({ route }) => route), ...GRAMMAR_ROUTES].filter(
      (route) => !covered.has(route),
    );
    expect(missing, 'canonical routes without a row in helpers/sweep-views.js').toEqual([]);
    const coveredOutside = new Set(ROWS.filter(({ outside }) => outside).map(({ row }) => row[1]));
    expect(
      CANONICAL.outsideShell
        .map(({ route }) => route)
        .filter((route) => !coveredOutside.has(route)),
      'routes outside the shell without a row',
    ).toEqual([]);
    const misplaced = ROWS.filter(({ row, outside }) => {
      const route = routeOf(row[3], outside ? 'outsideShell' : 'addresses');
      return row[1] === 'none' ? route !== null : route !== row[1];
    }).map(({ row }) => `${row[0]}: ${row[3]} is ${routeOf(row[3])}, not ${row[1]}`);
    expect(misplaced).toEqual([]);
  });
});

test.describe('axe, in both themes and both languages', () => {
  for (const entry of ROWS) {
    test(`${entry.row[0]} at ${entry.row[3]} (${entry.row[2]})`, async ({ page, request }) => {
      await openRow(page, request, entry);
      for (const language of LANGUAGES) {
        for (const theme of THEMES) {
          await choose(page, entry.row[4], entry.row[5], theme, language, entry.row[6]);
          await expectNoSeriousViolations(
            page,
            `${entry.row[0]} (${entry.row[2]}, ${theme}, ${language})`,
          );
        }
      }
    });
  }
});

test.describe('the keyboard', () => {
  for (const entry of ROWS) {
    test(`${entry.row[0]} at ${entry.row[3]} (${entry.row[2]})`, async ({ page, request }) => {
      const name = `${entry.row[0]} (${entry.row[2]})`;
      const reveal = entry.row[6];
      // The page as a visit shows it, before the step of the row: nobody has acted, so nothing holds the focus and the Tab
      // key starts at the top.
      await openRow(page, request, {
        ...entry,
        row: Object.assign([...entry.row], { 6: undefined }),
      });
      expect(
        await focusHolder(page),
        `${name}: the page took the focus on a visit, although nobody acted`,
      ).toBe('');
      const control = controlOf(reveal);
      if (reveal) {
        await reveal(page);
        // After the step the focus is where the step says: in the control it uses, or still nowhere. Only then may the
        // walk of a step with a control start at the top; a focus that went anywhere else is a finding.
        const within = control
          ? await control(page).evaluate((element) => element.contains(document.activeElement))
          : null;
        const holder = await focusHolder(page);
        if (control) {
          expect(
            within,
            `${name}: after the step the focus is not in the control the step uses, but at ${holder || 'nothing'}`,
          ).toBe(true);
        } else {
          expect(
            holder,
            `${name}: the step moved the focus and does not say which control it uses`,
          ).toBe('');
        }
      }
      await expectKeyboardWalk(page, name, { fromTop: control !== undefined });
    });
  }
});

test.describe('the scan for motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  // The control of the pass below: the scan finds the transitions of a page that did not ask for reduced motion, so an empty
  // answer means no motion and not a scan that sees nothing.
  test('finds the motion of a page that did not ask for reduced motion', async ({
    page,
    request,
  }) => {
    await openRow(page, request, {
      row: ['due', 'due', 'workshop', '/', 'due-view'],
      outside: false,
    });
    expect((await motionOnPage(page)).length).toBeGreaterThan(0);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const entry of ROWS) {
    test(`${entry.row[0]} at ${entry.row[3]} (${entry.row[2]})`, async ({ page, request }) => {
      await openRow(page, request, entry);
      expect(await motionOnPage(page), `${entry.row[0]}: motion on the page`).toEqual([]);
      // What the first keys wake up: the focus ring, a hover, the first control.
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      expect(await motionOnPage(page), `${entry.row[0]}: motion after the keys`).toEqual([]);
    });
  }
});

test.describe('the scan for targets', () => {
  // The control of the pass below: a row of links is scanned even when a word stands between them, a link in a sentence is not.
  test('scans a row of links, and leaves a link in a running text', async ({ page }) => {
    await page.setContent(
      `<nav><a href="#a">A</a> or <a href="#b">B</a></nav>
       <p>Read the <a href="#c">docs</a> for details</p>
       <p>See <a href="#d">more</a></p>
       <div><a href="#e">E</a> <a href="#f">F</a></div>
       <nav><a href="#g">G</a> or <a href="#h">H</a> or <a href="#i">I</a> or <a href="#j">J</a></nav>
       <p>Read the <a href="#k">docs</a> and the <a href="#l">FAQ</a> for details</p>`,
    );
    const small = await smallTargets(page);
    expect(small.map(({ name }) => /"(.*)"/.exec(name)?.[1])).toEqual([
      'A',
      'B',
      'E',
      'F',
      'G',
      'H',
      'I',
      'J',
    ]);
  });
});

test.describe('the keyboard walk', () => {
  // The control of the pass above: a walk that goes back to a control in the middle is a loop, and one that goes back to the
  // first control is the end of the round.
  for (const [name, target, end] of [
    ['a loop to the middle', 'b1', 'jumped'],
    ['the way back to the first control', 'b0', 'wrapped'],
  ]) {
    test(`ends as ${end} for ${name}`, async ({ page }) => {
      await page.setContent(
        `<button id="b0">0</button><button id="b1">1</button><button id="b2">2</button>
         <script>
           document.getElementById('b2').addEventListener('keydown', (event) => {
             if (event.key === 'Tab') { event.preventDefault(); document.getElementById('${target}').focus(); }
           });
         </script>`,
      );
      const walk = await walkWithTab(page);
      expect(walk.end).toBe(end);
    });
  }

  // The start of the walk: behind the control that holds the focus, so a step that moves the focus without saying so
  // shows as controls that are not reached, and at the top for a row whose step says that it uses a control.
  const THREE = '<button id="b0">0</button><button id="b1">1</button><button id="b2">2</button>';
  // The controls the walk stopped at, each once: a browser that keeps the focus on the last control when the round is over
  // stops there again and again, which is an end of the walk like any other (`stuck`).
  const distinctStops = (walk) => [
    ...new Set(walk.stops.filter((stop) => !stop.body).map((stop) => stop.index)),
  ];
  test('starts behind the control that holds the focus, and misses the ones before it', async ({
    page,
  }) => {
    await page.setContent(THREE);
    await page.locator('#b1').focus();
    const walk = await walkWithTab(page);
    expect(distinctStops(walk)).toEqual([2]);
    expect(walk.missed).toHaveLength(2);
  });

  test('starts at the top when asked, wherever the focus stands', async ({ page }) => {
    await page.setContent(THREE);
    await page.locator('#b1').focus();
    const walk = await walkWithTab(page, { fromTop: true });
    expect(distinctStops(walk)).toEqual([0, 1, 2]);
    expect(walk.missed).toEqual([]);
  });
});

test.describe('the phone, 390 px', () => {
  // A phone has a touch screen: `hasTouch` makes the viewport support touch events, and `isMobile` takes the meta viewport
  // into account and enables touch events (https://playwright.dev/docs/api/class-testoptions,
  // https://playwright.dev/docs/emulation#ismobile), so the pass runs as a phone does, not as a desktop window made narrow.
  test.use({ viewport: PHONE_VIEWPORT, hasTouch: true, isMobile: true });

  // The control of the emulation: the pass below is a phone pass only while the page meets a coarse pointer that cannot hover,
  // which the media queries of the app's phone trigger (`(pointer: coarse)`, tokens.css) read.
  test('meets a coarse pointer that cannot hover', async ({ page }) => {
    await page.setContent('<p>a phone</p>');
    const media = await page.evaluate(() => ({
      coarse: window.matchMedia('(pointer: coarse)').matches,
      noHover: window.matchMedia('(hover: none)').matches,
    }));
    expect(media).toEqual({ coarse: true, noHover: true });
  });

  // The control of the pass below: a page with an element wider than the screen is refused as `isMobile` draws it, a page that
  // fits is not, so a pass that finds nothing means nothing scrolls and not a check that cannot fail.
  test('refuses a page with an element wider than the screen, and keeps one that fits', async ({
    page,
  }) => {
    const viewport = '<meta name="viewport" content="width=device-width, initial-scale=1">';
    await page.setContent(`${viewport}<p>fits</p>`);
    await expectNoSidewaysScroll(page, 'a page that fits');
    await page.setContent(`${viewport}<div style="width: 1200px; height: 20px">too wide</div>`);
    await expect(expectNoSidewaysScroll(page, 'a page too wide')).rejects.toThrow(
      /the page scrolls sideways/,
    );
  });

  for (const entry of ROWS) {
    test(`${entry.row[0]} at ${entry.row[3]} (${entry.row[2]})`, async ({ page, request }) => {
      await openRow(page, request, entry);
      const view = `${entry.row[0]} (${entry.row[2]}, phone)`;
      await expectNoSidewaysScroll(page, view);
      const small = await smallTargets(page);
      expect(
        small.map(({ name, width, height }) => `${name} ${width}x${height}`),
        `${view}: controls smaller than 44 px`,
      ).toEqual([]);
      await expectNoSeriousViolations(page, view);
    });
  }
});

/**
 * The dialogs of the app, one of each kind: `[name, scenario, address, view, opener, viewport]`. The opener is the control
 * that opens the dialog; the dialog must hold the focus, close with Escape, and give the focus back to it.
 */
const DIALOGS = [
  ['the search', 'workshop', '/', 'due-view', (page) => page.getByTestId('search-open'), undefined],
  [
    'the lenses behind More',
    'workshop',
    '/',
    'due-view',
    (page) => page.getByTestId('bottom-more'),
    PHONE_VIEWPORT,
  ],
  [
    'the question before a retirement',
    'catalog-admin',
    '/catalogs/service/customer-portal',
    'catalogs-view',
    (page) => page.getByTestId('retire-entry'),
    undefined,
  ],
  [
    'the dialog of a repository',
    'config-admin',
    '/settings/configuration',
    'configuration-view',
    (page) =>
      page
        .getByTestId('table--repositories')
        .getByRole('button', { name: 'Edit row 1 of Repositories', exact: true }),
    undefined,
  ],
];

test.describe('the dialogs', () => {
  for (const [name, scenario, address, view, opener, viewport] of DIALOGS) {
    test(`${name} holds the focus, closes with Escape and gives the focus back`, async ({
      page,
      request,
    }) => {
      if (viewport) await page.setViewportSize(viewport);
      await openRow(page, request, { row: [name, '', scenario, address, view], outside: false });
      const trigger = opener(page);
      await trigger.focus();
      await page.keyboard.press('Enter');
      const dialog = page.locator('dialog[open]').last();
      await expect(dialog).toBeVisible();
      // A modal dialog makes the page inert: the focus is in the dialog, or with the browser (the body) after its last control.
      const inside = () =>
        dialog.evaluate(
          (element) =>
            element.contains(document.activeElement) || document.activeElement === document.body,
        );
      expect(await inside(), `${name}: the focus is in the dialog when it opens`).toBe(true);
      for (let press = 0; press < 40; press += 1) {
        await page.keyboard.press(press % 5 === 4 ? 'Shift+Tab' : 'Tab');
        expect(await inside(), `${name}: the focus left the dialog at the press ${press + 1}`).toBe(
          true,
        );
      }
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog[open]')).toHaveCount(0);
      expect(
        await trigger.evaluate((element) => element === document.activeElement),
        `${name}: the focus is back at what opened the dialog`,
      ).toBe(true);
    });
  }
});

/**
 * The person picker with its list open: `[name, address, reach, inDialog]`. `reach` brings the picker on screen and returns
 * its field (the combobox), by role, so that it is found in both languages.
 */
const PERSON_PICKERS = [
  [
    'the person picker in a form',
    noteAddress(NOTES.N3),
    (page) => field(page, '/owner').getByRole('combobox'),
    false,
  ],
  [
    'the person picker in the row editor dialog of a note',
    noteAddress(NOTES.N2),
    async (page) => {
      await page
        .getByTestId('table--actions')
        .getByRole('button', { name: /^(Add action|Maßnahme hinzufügen)$/ })
        .click();
      return page.getByRole('dialog').getByRole('combobox');
    },
    true,
  ],
];

/** The requests to `/api/v1` of a page that have not answered yet, kept by a listener put on the page at its start. */
const inFlight = new WeakMap();

/** Counts the requests to `/api/v1` that are on their way, so a test can wait until none is. */
function trackRequests(page) {
  const open = new Set();
  inFlight.set(page, open);
  // The event stream stays open as long as the page does: it is no answer to wait for.
  const api = (request) => {
    const { pathname } = new URL(request.url());
    return pathname.startsWith('/api/v1/') && pathname !== '/api/v1/events';
  };
  page.on('request', (request) => api(request) && open.add(request));
  page.on('requestfinished', (request) => open.delete(request));
  page.on('requestfailed', (request) => open.delete(request));
}

test.beforeEach(({ page }) => trackRequests(page));

/**
 * Waits until the lookups of the picker (the persons, the teams, the roles) have answered: no request to the server is
 * on its way, however long one takes, and the list holds its options. Every answer that changes the options puts the
 * option in reach back to none, so the first key must come after the last one.
 */
async function pickerSettled(input) {
  const page = input.page();
  const list = page.locator(`#${await input.getAttribute('aria-controls')}`);
  await expect
    .poll(
      async () => inFlight.get(page).size === 0 && ((await list.textContent()) ?? '').trim() !== '',
      {
        message: 'the lookups of the picker settle',
      },
    )
    .toBe(true);
  // The options of the last answer are in the list one frame after it: let that frame pass.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

/** Opens the list of the picker from the keyboard, the first option in reach, and returns the field. */
async function openPicker(page, reach) {
  const input = await reach(page);
  await pickerSettled(input);
  await input.focus();
  await page.keyboard.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(`#${await input.getAttribute('aria-controls')}`)).toBeVisible();
  return input;
}

test.describe('the person picker, its list open', () => {
  for (const [name, address, reach, inDialog] of PERSON_PICKERS) {
    const row = [name, '', 'workshop', address, 'document-sheet'];

    test(`${name}: axe in both themes and both languages`, async ({ page, request }) => {
      const reveal = async (target) => {
        await openPicker(target, reach);
      };
      await openRow(page, request, { row: [...row, undefined, reveal], outside: false });
      for (const language of LANGUAGES) {
        for (const theme of THEMES) {
          await choose(page, row[4], undefined, theme, language, reveal);
          await expectNoSeriousViolations(page, `${name} (${theme}, ${language})`);
        }
      }
    });

    test(`${name}: the keys move through the list, and Escape closes the list first`, async ({
      page,
      request,
    }) => {
      await openRow(page, request, { row, outside: false });
      const input = await openPicker(page, reach);
      const list = page.locator(`#${await input.getAttribute('aria-controls')}`);
      const options = list.getByRole('option');
      const inReach = async (option) =>
        expect(input).toHaveAttribute('aria-activedescendant', await option.getAttribute('id'));
      // The focus stays in the field; the option in reach is named by aria-activedescendant.
      await expect(input).toBeFocused();
      await inReach(options.first());
      await page.keyboard.press('ArrowDown');
      await inReach(options.nth(1));
      await page.keyboard.press('End');
      await inReach(options.last());
      await page.keyboard.press('Home');
      await inReach(options.first());
      await expect(options.first()).toHaveAttribute('aria-selected', 'true');
      await expect(input).toBeFocused();
      // Escape closes the list and keeps the focus in the field, and in a dialog the dialog stays open.
      await page.keyboard.press('Escape');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await expect(list).toBeHidden();
      await expect(input).toBeFocused();
      await expect(page.locator('dialog[open]')).toHaveCount(inDialog ? 1 : 0);
      if (inDialog) {
        // With the list closed and nothing typed, the next Escape is the dialog's.
        await page.keyboard.press('Escape');
        await expect(page.locator('dialog[open]')).toHaveCount(0);
      }
    });
  }
});

/**
 * The kit tooltip in the state no address shows, open: a lobe of the seal, whose tooltip describes it, and an entry of the
 * collapsed rail, whose tooltip holds its name, its description and its keys. Each is opened by the focus, the way a keyboard opens it.
 */
const OPEN_TOOLTIPS = [
  [
    'the tooltip of a seal lobe',
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`,
    'samm-view',
    async (page) => {
      await page.getByTestId('maturity-seal').locator('a[data-practice="sm"]').focus();
      await expect(page.getByTestId('seal-tip-sm')).toBeVisible();
    },
  ],
  [
    'the tooltip of a collapsed rail entry',
    '/',
    'due-view',
    async (page) => {
      // The collapsed rail is remembered across the reloads of the passes: collapse it only when it is open.
      const toggle = page.getByTestId('rail-toggle');
      if ((await toggle.getAttribute('aria-pressed')) !== 'true') await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      // The tooltip opens on keyboard focus only (`:focus-visible`), and a focus set by a script after the click is none:
      // the entry is reached with the keys, from the one before it.
      await page.getByTestId('nav-isms').focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(page.getByTestId('nav-isms')).toBeFocused();
      await expect(page.getByTestId('rail-tip-nav-isms')).toBeVisible();
    },
  ],
];

test.describe('an open tooltip', () => {
  for (const [name, address, view, reveal] of OPEN_TOOLTIPS) {
    test(`${name}: axe in both themes and both languages`, async ({ page, request }) => {
      await openRow(page, request, {
        row: [name, '', 'workshop', address, view, undefined, reveal],
        outside: false,
      });
      for (const language of LANGUAGES) {
        for (const theme of THEMES) {
          await choose(page, view, undefined, theme, language, reveal);
          await expectNoSeriousViolations(page, `${name} (${theme}, ${language})`);
        }
      }
    });
  }
});
