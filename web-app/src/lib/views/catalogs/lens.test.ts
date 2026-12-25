import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { forgetDeclaredCatalogs } from '../../catalogs/catalogs';
import {
  ANNOUNCE_DELAY_MS,
  announcements,
  clearAnnouncements,
} from '../../shell/announcer.svelte';
import { breadcrumb } from '../../stores/breadcrumb';
import { resetKit, useProfile } from '../documents/testkit';
import CatalogsView, { resetFirstVisit } from './CatalogsView.svelte';

/**
 * The Catalogs lens against the `workshop`, `read-only`, `catalog-admin` and `empty` profiles of the scenario mock
 * (AUN-TEST-1): the catalogs the server declares, the entries of one with their marks and filter, the action *New* with
 * and without the right, an address that is no address of the lens, and a list that follows the event stream.
 */
afterEach(() => {
  resetKit();
  forgetDeclaredCatalogs();
});
beforeEach(() => {
  // The first visit of the page session opens the first catalog; the other tests look at the lists themselves.
  resetFirstVisit();
  forgetDeclaredCatalogs();
});

const CATALOG = (catalog: string) => ({ route: 'catalogs.catalog', params: { catalog } });

/** The catalogs the mock declares, in its order (`catalogs-declared.json`). */
const DECLARED = [
  'team',
  'role',
  'service',
  'system',
  'external',
  'external-party-type',
  'company',
  'skill',
  'topic',
  'data-class',
  'incident-severity',
  'response-action',
  'notification-channel',
  'root-cause-category',
];

describe('the catalogs', () => {
  it('opens the first declared catalog at the first visit, in place of the address', async () => {
    await useProfile('catalog-admin');
    const onnavigate = vi.fn();
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate });
    await waitFor(() =>
      expect(onnavigate).toHaveBeenCalledWith(`/catalogs/${DECLARED[0]}`, { replace: true }),
    );
  });

  it('reads the declared catalogs once and lists them by their descriptors in the declared order', async () => {
    const kit = await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    await screen.findByTestId('catalog-notification-channel');
    expect(screen.getByTestId('catalog-data-class')).toHaveTextContent('Data classes');
    expect(screen.getByTestId('catalog-company')).toHaveTextContent('Companies');
    expect(kit.requests.filter((request) => request === 'GET /api/v1/catalogs')).toHaveLength(1);
  });

  it('opens a declared catalog that no release of the application knew', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('data-class'), onnavigate: vi.fn() });
    expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
    expect(screen.getByTestId('catalog-data-class')).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByTestId('not-found-view')).toBeNull();
  });

  it('says what went wrong when the declared catalogs cannot be read, and reads them again', async () => {
    await useProfile('catalog-admin', 'en');
    const read = vi
      .spyOn(apiClient, 'listCatalogs')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    await fireEvent.click(await screen.findByTestId('catalogs-retry'));
    expect(await screen.findByTestId('catalog-team')).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('lists the declared catalogs in their order once the lens was visited, without a request', async () => {
    const kit = await useProfile('catalog-admin');
    const first = render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    await screen.findByTestId('entry-list');
    first.unmount();
    const before = kit.requests.length;
    const view = render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    const list = await screen.findByTestId('catalog-list');
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(DECLARED.map((catalog) => `/catalogs/${catalog}`));
    expect(screen.getByTestId('catalog-service')).toHaveTextContent('Services');
    expect(screen.getByTestId('catalog-external')).toHaveTextContent('External parties');
    expect(kit.requests.slice(before)).toEqual([]);
    view.unmount();
  });

  it('leads to the pages of the directory, the persons and the import, under the catalogs', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    await screen.findByTestId('entry-list');
    const nav = screen.getByTestId('directory-nav');
    expect(within(nav).getByTestId('directory-persons')).toHaveAttribute(
      'href',
      '/directory/persons',
    );
    expect(within(nav).getByTestId('directory-import')).toHaveAttribute(
      'href',
      '/directory/import',
    );
    // The catalogs stay the only rows of their list.
    expect(within(screen.getByTestId('catalog-list')).getAllByRole('link')).toHaveLength(
      DECLARED.length,
    );
  });

  it('keeps the list of the catalogs beside the entries and marks the catalog that is open', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
    expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
    expect(screen.getByTestId('catalog-service')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('catalog-team')).not.toHaveAttribute('aria-current');
  });

  describe('a visit by the address', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    it('leaves the focus where it is when the address names a catalog: nobody acted, and Tab starts at the top', async () => {
      await useProfile('catalog-admin', 'en');
      render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
      expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
      expect(await screen.findByRole('heading', { level: 1, name: 'Services' })).toBeInTheDocument();
      // The catalog is known only once the declared list is read: it is the object of the address all the same, not a
      // second object the person opened.
      await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS + 20));
      expect(document.activeElement).toBe(document.body);
      expect(announcements.polite).toEqual([]);
    });

    it('says nothing when the address names an entry, whose sheet is still read', async () => {
      await useProfile('catalog-admin', 'en');
      render(CatalogsView, {
        route: 'catalogs.entry',
        params: { catalog: 'service', id: 'payment-api' },
        onnavigate: vi.fn(),
      });
      expect(await screen.findByTestId('entry-sheet')).toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS + 20));
      expect(document.activeElement).toBe(document.body);
      expect(announcements.polite).toEqual([]);
    });

    it('shows the catalog of the address by its id, and "Loading…" in its column, until the declared list is read', async () => {
      await useProfile('catalog-admin', 'en');
      let answer: (list: Awaited<ReturnType<typeof apiClient.listCatalogs>>) => void = () => {};
      const read = apiClient.listCatalogs.bind(apiClient);
      vi.spyOn(apiClient, 'listCatalogs').mockImplementation(
        () => new Promise((resolve) => (answer = resolve)),
      );
      render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
      expect(await screen.findByText('Loading…')).toBeInTheDocument();
      expect(get(breadcrumb)).toEqual([{ label: 'Service', href: '/catalogs/service' }]);
      vi.mocked(apiClient.listCatalogs).mockRestore();
      answer(await read());
      expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
      expect(screen.queryByText('Loading…')).toBeNull();
      expect(get(breadcrumb)).toEqual([{ label: 'Services', href: '/catalogs/service' }]);
      expect(document.activeElement).toBe(document.body);
    });

    it('leaves the focus where it is when the address names a new entry', async () => {
      await useProfile('catalog-admin', 'en');
      render(CatalogsView, {
        route: 'catalogs.new',
        params: { catalog: 'service' },
        onnavigate: vi.fn(),
      });
      expect(await screen.findByTestId('entry-sheet')).toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS + 20));
      expect(document.activeElement).toBe(document.body);
      expect(announcements.polite).toEqual([]);
    });

    it('takes no focus and says nothing when the address names no catalog', async () => {
      await useProfile('catalog-admin', 'en');
      render(CatalogsView, { ...CATALOG('nothing'), onnavigate: vi.fn() });
      expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS + 20));
      expect(document.activeElement).toBe(document.body);
      expect(announcements.polite).toEqual([]);
      expect(announcements.assertive).toEqual([]);
    });

    it('keeps the levels of the address while the declared catalogs cannot be read', async () => {
      await useProfile('catalog-admin', 'en');
      vi.spyOn(apiClient, 'listCatalogs').mockRejectedValue(new Error('down'));
      render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
      expect(await screen.findByTestId('catalogs-retry')).toBeInTheDocument();
      expect(document.activeElement).toBe(document.body);
      // The page does not stay at "Loading…" where the read failed: the notice says it and offers to read again.
      expect(screen.queryByText('Loading…')).toBeNull();
      expect(get(breadcrumb)).toEqual([{ label: 'Service', href: '/catalogs/service' }]);
    });

    it('names the entry of the address by its id while nothing of it can be read', async () => {
      await useProfile('catalog-admin', 'en');
      vi.spyOn(apiClient, 'listCatalogs').mockRejectedValue(new Error('down'));
      render(CatalogsView, {
        route: 'catalogs.entry',
        params: { catalog: 'service', id: 'payment-api' },
        onnavigate: vi.fn(),
      });
      expect(await screen.findByTestId('catalogs-retry')).toBeInTheDocument();
      expect(screen.queryByText('Loading…')).toBeNull();
      await waitFor(() =>
        expect(get(breadcrumb)).toEqual([
          { label: 'Service', href: '/catalogs/service' },
          { label: 'payment-api', href: '/catalogs/service/payment-api' },
        ]),
      );
    });
  });

  it('shows the not-found view for an address that names no catalog', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('nothing'), onnavigate: vi.fn() });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([]);
  });

  describe('the announcement of an entry the person chose', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    const ENTRY = { route: 'catalogs.entry', params: { catalog: 'service', id: 'payment-api' } };

    /**
     * Listens to the polite region: every text written into it, in the order it was said. A text stays in the region
     * until the next announcement empties it, and the next text follows the pause of the announcer later, so reading
     * the region several times within that pause misses no text and sees the empty region between two of them. The
     * region is read once more when the listening stops: on a loaded machine the timers of a whole pause can come due
     * together, and the text that was said last is in the region then all the same.
     */
    function listen(): { said: string[]; stop: () => void } {
      const said: string[] = [];
      let last = '';
      const read = () => {
        const now = announcements.polite.join('\n');
        if (now === last) return;
        last = now;
        said.push(...announcements.polite);
      };
      const timer = setInterval(read, ANNOUNCE_DELAY_MS / 10);
      return {
        said,
        stop: () => {
          clearInterval(timer);
          read();
        },
      };
    }

    /** Draws the entries of the services and chooses one of them, as a click on its row does. */
    async function chooseEntry() {
      const view = render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
      expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
      await view.rerender(ENTRY);
    }

    /** Waits longer than the pause of the announcer, so that a text that was accepted is written. */
    const pause = () => new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 3));

    it('says the name once the entry is read, and nothing while a slow read is under way', async () => {
      await useProfile('catalog-admin', 'en');
      const original = apiClient.getCatalogEntry.bind(apiClient);
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      vi.spyOn(apiClient, 'getCatalogEntry').mockImplementation(async (catalog, id) => {
        await gate;
        return original(catalog, id);
      });
      const heard = listen();
      await chooseEntry();
      // The sheet is still read: the crumb may say so, the live region does not.
      expect(await screen.findByText('Loading…')).toBeInTheDocument();
      await pause();
      expect(heard.said).toEqual([]);
      release();
      expect(await screen.findByTestId('entry-sheet')).toBeInTheDocument();
      await pause();
      heard.stop();
      expect(heard.said).toEqual(['Entry Payment API opened']);
    });

    it('says the name once after a fast read', async () => {
      await useProfile('catalog-admin', 'en');
      const heard = listen();
      await chooseEntry();
      expect(await screen.findByTestId('entry-sheet')).toBeInTheDocument();
      await pause();
      heard.stop();
      expect(heard.said).toEqual(['Entry Payment API opened']);
    });

    it('says the id once after a read that failed', async () => {
      await useProfile('catalog-admin', 'en');
      vi.spyOn(apiClient, 'getCatalogEntry').mockRejectedValue(new TypeError('Failed to fetch'));
      const heard = listen();
      await chooseEntry();
      expect(await screen.findByTestId('catalogs-retry')).toBeInTheDocument();
      await pause();
      heard.stop();
      expect(heard.said).toEqual(['Entry payment-api opened']);
    });

    it('says the name of an entry chosen after the read of another one failed, not its id', async () => {
      await useProfile('catalog-admin', 'en');
      const original = apiClient.getCatalogEntry.bind(apiClient);
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      // The read of the first entry fails; the read of the second one waits and is then answered.
      vi.spyOn(apiClient, 'getCatalogEntry').mockImplementation(async (catalog, id) => {
        if (id === 'payment-api') throw new TypeError('Failed to fetch');
        await gate;
        return original(catalog, id);
      });
      const view = render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
      expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
      await view.rerender(ENTRY);
      expect(await screen.findByTestId('catalogs-retry')).toBeInTheDocument();
      await pause();
      clearAnnouncements();
      const heard = listen();
      await view.rerender({
        route: 'catalogs.entry',
        params: { catalog: 'service', id: 'customer-portal' },
      });
      await pause();
      // The failure belonged to the entry that was left: the new one is still read, and nothing is said of it yet.
      expect(heard.said).toEqual([]);
      expect(screen.queryByTestId('catalogs-retry')).toBeNull();
      release();
      expect(await screen.findByTestId('entry-sheet')).toBeInTheDocument();
      await pause();
      heard.stop();
      expect(heard.said).toEqual(['Entry Customer Portal opened']);
    });
  });
});

describe('the descriptors of the declared catalogs', () => {
  it('lists the declared catalogs of the workshop with name, icon and description, in declared order', async () => {
    await useProfile('workshop');
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    const team = await screen.findByTestId('catalog-team');
    expect(
      within(screen.getByTestId('catalog-list'))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(DECLARED.map((catalog) => `/catalogs/${catalog}`));
    expect(team).toHaveTextContent('Teams');
    expect(team).toHaveTextContent('The teams of the organisation, each below its parent team');
    expect(screen.queryByTestId('catalog-team-label-marks')).toBeNull();
  });

  it('lists a catalog the server declares besides, without a change of the code', async () => {
    const extra = {
      id: 'supplier-tier',
      descriptor: {
        name: { en: 'Supplier tiers', de: 'Lieferantenstufen' },
        description: { en: 'How close a supplier works with us' },
        icon: 'state-person',
        color: 'green',
      },
      readOnly: false,
      source: 'application',
      tailoredIn: null,
      tag: null,
    };
    await useProfile('catalog-admin', 'en', {
      'GET /api/v1/catalogs': { catalogs: [extra] },
    });
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    const row = await screen.findByTestId('catalog-supplier-tier');
    expect(row).toHaveAttribute('href', '/catalogs/supplier-tier');
    expect(row).toHaveTextContent('Supplier tiers');
    expect(row).toHaveTextContent('How close a supplier works with us');
  });

  it('marks a colour and an icon it cannot show, and draws the swatch in grey', async () => {
    await useProfile('catalog-admin', 'en', {
      'GET /api/v1/catalogs': {
        catalogs: [
          {
            id: 'odd',
            descriptor: { name: { en: 'Odd things' }, icon: 'no-such-icon', color: 'violet' },
            readOnly: false,
            source: 'application',
            tailoredIn: null,
            tag: null,
          },
        ],
      },
    });
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    await screen.findByTestId('catalog-odd');
    expect(screen.getByTestId('catalog-odd-label-marks')).toHaveTextContent(
      'Colour not shown and Icon not shown',
    );
  });

  it('says that a catalog is read-only in its row', async () => {
    await useProfile('workshop');
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    await screen.findByTestId('catalog-notification-channel');
    expect(screen.getByTestId('catalog-notification-channel-read-only')).toHaveTextContent(
      'Read-only',
    );
    expect(screen.queryByTestId('catalog-team-read-only')).toBeNull();
  });

  it('shows what a tag catalog applies to and how many of its entries one holds', async () => {
    await useProfile('workshop');
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    const tag = await screen.findByTestId('catalog-company-tag');
    expect(tag.tagName).toBe('DL');
    expect(tag).toHaveTextContent('Tags');
    expect(tag).toHaveTextContent('Persons');
    expect(tag).toHaveTextContent('How many');
    expect(tag).toHaveTextContent('One each');
    expect(screen.queryByTestId('catalog-team-tag')).toBeNull();
  });

  it('names the entries of other catalogs a tag catalog applies to in the language of the page', async () => {
    await useProfile('catalog-admin', 'de', {
      'GET /api/v1/catalogs': {
        catalogs: [
          {
            id: 'criticality',
            descriptor: { name: { en: 'Criticality', de: 'Kritikalität' } },
            readOnly: false,
            source: 'application',
            tailoredIn: null,
            tag: { appliesTo: ['documents', 'entries'], cardinality: 'one' },
          },
        ],
      },
    });
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    expect(await screen.findByTestId('catalog-criticality-tag')).toHaveTextContent(
      'Dokumente und Katalogeinträge',
    );
  });

  it('says it in German', async () => {
    await useProfile('workshop', 'de');
    render(CatalogsView, { route: 'catalogs', params: {}, onnavigate: vi.fn() });
    expect(await screen.findByTestId('catalog-notification-channel')).toHaveTextContent(
      'Meldewege',
    );
    expect(screen.getByTestId('catalog-company-tag')).toHaveTextContent('Personen');
    expect(screen.getByTestId('catalog-notification-channel-read-only')).toHaveTextContent(
      'Nur zum Lesen',
    );
  });
});

describe('the entries of a read-only catalog', () => {
  it('offers New as an act that says why not, and leads to the configuration that tailors it', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('notification-channel'), onnavigate: vi.fn() });
    const act = await screen.findByTestId('new-entry');
    expect(act.tagName).toBe('BUTTON');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    expect(act).toHaveAccessibleDescription(
      expect.stringContaining('This catalog can be read only.'),
    );
    const source = screen.getByTestId('catalog-source');
    expect(source).toHaveTextContent(/Tailored in the configuration of /);
    expect(within(source).getByTestId('catalog-configuration')).toHaveAttribute(
      'href',
      '/settings/configuration',
    );
    expect(await screen.findByTestId('entry-reporting-portal')).toHaveTextContent(
      'Reporting portal',
    );
  });

  it('says no configuration for a catalog that is not read-only', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    await screen.findByTestId('entry-list');
    expect(screen.queryByTestId('catalog-source')).toBeNull();
  });
});

describe('the entries of a catalog', () => {
  it('lists every entry with its name and id, and marks the retired ones with a dot', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
    const list = await screen.findByTestId('entry-list');
    expect(list.querySelectorAll('li')).toHaveLength(8);
    const row = screen.getByTestId('entry-payment-api');
    expect(row).toHaveTextContent('Payment API');
    expect(row).toHaveTextContent('payment-api');
    expect(row).toHaveAttribute('href', '/catalogs/service/payment-api');
    expect(screen.getByTestId('entry-ledger')).toHaveTextContent('Retired');
    expect(row).not.toHaveTextContent('Retired');
    expect(screen.getByText('8 entries')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([{ label: 'Services', href: '/catalogs/service' }]);
  });

  it('filters by name or id, and says when nothing matches', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
    const list = await screen.findByTestId('entry-list');
    await fireEvent.input(screen.getByLabelText('Filter by name'), { target: { value: 'REPORT' } });
    expect(list.querySelectorAll('li')).toHaveLength(2);
    await fireEvent.input(screen.getByLabelText('Filter by name'), { target: { value: 'zzz' } });
    expect(await screen.findByText('No entry matches')).toBeInTheDocument();
  });

  describe('the count while filtering (UA-042)', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    /** Opens the services with real timers, then takes over the clock for the filter. */
    async function openServices() {
      await useProfile('catalog-admin');
      render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
      await screen.findByTestId('entry-list');
      vi.useFakeTimers();
    }

    const filter = (value: string) =>
      fireEvent.input(screen.getByLabelText('Filter by name'), { target: { value } });

    it('says in the head how many of the entries the filter shows, and the whole count without it', async () => {
      await openServices();
      await filter('REPORT');
      expect(screen.getByText('2 of 8 entries')).toBeInTheDocument();
      expect(screen.queryByText('8 entries')).toBeNull();
      await filter('');
      expect(screen.getByText('8 entries')).toBeInTheDocument();
    });

    it('says the count politely once the person stops typing', async () => {
      await openServices();
      await filter('REP');
      await vi.advanceTimersByTimeAsync(300);
      await filter('REPORT');
      await vi.advanceTimersByTimeAsync(300);
      // Nothing is said while the person is still typing: no state in between.
      expect(announcements.polite).toEqual([]);
      await vi.advanceTimersByTimeAsync(300);
      expect(announcements.polite).toEqual(['2 of 8 entries']);
      expect(announcements.assertive).toEqual([]);
    });

    it('says that no entry matches and how to see more', async () => {
      await openServices();
      await filter('zzz');
      await vi.advanceTimersByTimeAsync(600);
      expect(announcements.polite).toEqual(['No entry matches. Change the filter to see more.']);
    });

    it('says it in German', async () => {
      await useProfile('catalog-admin', 'de');
      render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
      await screen.findByTestId('entry-list');
      vi.useFakeTimers();
      await fireEvent.input(screen.getByLabelText('Nach Namen filtern'), {
        target: { value: 'REPORT' },
      });
      expect(screen.getByText('2 von 8 Einträgen')).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(600);
      expect(announcements.polite).toEqual(['2 von 8 Einträgen']);
    });
  });

  it('offers New as a link with the right to administer the catalogs', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    const act = await screen.findByTestId('new-entry');
    expect(act).toHaveTextContent('New entry');
    expect(act).toHaveAttribute('href', '/catalogs/team/new');
  });

  it.each(['workshop', 'read-only'])(
    'offers New as an act that says why not, in %s',
    async (profile) => {
      await useProfile(profile);
      render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
      const act = await screen.findByTestId('new-entry');
      expect(act.tagName).toBe('BUTTON');
      expect(act).toHaveAttribute('aria-disabled', 'true');
      expect(
        screen.getByText('Changing the catalogs needs the right to administer them.'),
      ).toBeInTheDocument();
      expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
    },
  );

  it('follows New on the create key N with the right to administer, and names the key at the link', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    const act = await screen.findByTestId('new-entry');
    const clicks = vi.fn((event: Event) => event.preventDefault());
    act.addEventListener('click', clicks);
    expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
    expect(screen.getByTestId('new-entry-keys')).toHaveTextContent('N');
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('only moves the focus to New on N without the right, whose reason stands beside it', async () => {
    await useProfile('workshop');
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    const act = await screen.findByTestId('new-entry');
    expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() => expect(act).toHaveFocus());
    expect(act).toHaveAccessibleDescription(
      expect.stringContaining('Changing the catalogs needs the right to administer them.'),
    );
  });

  it('takes no create key while the focus is in the filter, where N is typed', async () => {
    await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    const act = await screen.findByTestId('new-entry');
    await screen.findByTestId('entry-list');
    const clicks = vi.fn((event: Event) => event.preventDefault());
    act.addEventListener('click', clicks);
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    screen.getByLabelText('Filter by name').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(clicks).not.toHaveBeenCalled();
  });

  it('says that a catalog is empty, and invites the first entry only to a person who may add it', async () => {
    await useProfile('empty');
    const admin = render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
    expect(await screen.findByText('No entries yet')).toBeInTheDocument();
    expect(screen.getByText('Add the first one.')).toBeInTheDocument();
    admin.unmount();
    resetKit();
    await useProfile('read-only', 'en', { 'GET /api/v1/catalogs/service': { entries: [] } });
    render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
    expect(
      await screen.findByText('Nothing has been entered in this catalog yet.'),
    ).toBeInTheDocument();
  });

  it('reads the list again when the event stream names the catalog, and not for another', async () => {
    const kit = await useProfile('catalog-admin');
    render(CatalogsView, { ...CATALOG('service'), onnavigate: vi.fn() });
    await screen.findByTestId('entry-list');
    const reads = () =>
      kit.requests.filter((request) => request === 'GET /api/v1/catalogs/service').length;
    expect(reads()).toBe(1);
    kit.emit('catalog-changed', { catalog: 'team', id: 'payments' });
    kit.emit('document-saved', { repository: 'x', id: 'y' });
    expect(reads()).toBe(1);
    kit.scenario.goto('service-created');
    kit.emit('catalog-changed', { catalog: 'service', id: 'notification-gateway' });
    expect(await screen.findByTestId('entry-notification-gateway')).toBeInTheDocument();
    expect(reads()).toBe(2);
  });

  it('says what went wrong when the list cannot be read', async () => {
    await useProfile('catalog-admin', 'en', {
      'GET /api/v1/catalogs/team': new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), {
        status: 503,
      }),
    });
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
  });

  it('offers to read a list again that could not be read, as the other lenses do (UA-081)', async () => {
    await useProfile('catalog-admin', 'en');
    const read = vi
      .spyOn(apiClient, 'getCatalog')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    const again = await screen.findByTestId('catalogs-retry');
    expect(again).toHaveTextContent('Try again');
    await fireEvent.click(again);
    expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByTestId('catalogs-retry')).toBeNull());
  });

  describe('the end of a retry', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    /** The heading of the object column, the page's `h1`. */
    const objectHeading = () =>
      screen.getByTestId('catalogs-view').querySelector<HTMLElement>('[data-object-column] h1');

    it('says a retry that fails with the same refusal again, though the notice does not change', async () => {
      await useProfile('catalog-admin', 'en');
      const read = vi
        .spyOn(apiClient, 'getCatalog')
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockRejectedValueOnce(new TypeError('Failed to fetch'));
      render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
      const again = await screen.findByTestId('catalogs-retry');
      // The notice says the first refusal as it appears.
      await waitFor(() => expect(announcements.assertive).not.toEqual([]));
      const said = [...announcements.assertive];
      clearAnnouncements();
      await fireEvent.click(again);
      await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(announcements.assertive).toEqual([said[0]]));
      expect(screen.getByTestId('catalogs-retry')).toBeInTheDocument();
    });

    it('moves the focus from Try again to the heading of what a retry that succeeded shows', async () => {
      await useProfile('catalog-admin', 'en');
      vi.spyOn(apiClient, 'getCatalog').mockRejectedValueOnce(new TypeError('Failed to fetch'));
      render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
      const again = await screen.findByTestId('catalogs-retry');
      again.focus();
      await fireEvent.click(again);
      expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByTestId('catalogs-retry')).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(objectHeading()));
      expect(objectHeading()).not.toBeNull();
    });

    it('moves the focus to the link one level up when the retry ends while the sheet is still read', async () => {
      await useProfile('catalog-admin', 'en');
      // The entry cannot be read at first, and the schema its sheet needs is still under way when the retry ends: the
      // sheet has no heading yet, and the focus must not fall to the page with the notice that goes. The test page has
      // room for the object only, so the link one level up is what stands nearest to it.
      vi.spyOn(apiClient, 'getCatalogEntry').mockRejectedValueOnce(new TypeError('Failed to fetch'));
      vi.spyOn(apiClient, 'getCatalogSchema').mockImplementation(() => new Promise(() => {}));
      render(CatalogsView, {
        route: 'catalogs.entry',
        params: { catalog: 'service', id: 'payment-api' },
        onnavigate: vi.fn(),
      });
      const again = await screen.findByTestId('catalogs-retry');
      again.focus();
      await fireEvent.click(again);
      await waitFor(() => expect(screen.queryByTestId('catalogs-retry')).toBeNull());
      expect(objectHeading()).toBeNull();
      await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('triage-up')));
    });

    it('leaves the focus where the person moved it before the retry ended', async () => {
      await useProfile('catalog-admin', 'en');
      const original = apiClient.getCatalog.bind(apiClient);
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      vi.spyOn(apiClient, 'getCatalog')
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockImplementationOnce(async (catalog) => {
          await gate;
          return original(catalog);
        });
      render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
      const again = await screen.findByTestId('catalogs-retry');
      again.focus();
      await fireEvent.click(again);
      const elsewhere = screen.getByTestId('catalog-service');
      elsewhere.focus();
      release();
      expect(await screen.findByTestId('entry-list')).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByTestId('catalogs-retry')).toBeNull());
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(document.activeElement).toBe(elsewhere);
    });
  });

  it('drops the failure of a list when the catalogs are shown, which makes no request that could clear it', async () => {
    await useProfile('catalog-admin', 'en', {
      'GET /api/v1/catalogs/team': new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), {
        status: 503,
      }),
    });
    const view = render(CatalogsView, { ...CATALOG('team'), onnavigate: vi.fn() });
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    await view.rerender({ route: 'catalogs', params: {}, onnavigate: vi.fn() });
    expect(await screen.findByTestId('catalog-list')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText(/The Git server cannot be reached/)).not.toBeInTheDocument(),
    );
  });
});
