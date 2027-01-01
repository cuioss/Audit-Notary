import { fireEvent, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import type { DueItem } from '../api/types';
import { ApiError } from '../api/errors';
import { currentLocale } from '../i18n';
import { session } from '../stores/app';
import { findAlert } from '../test/notices';
import AppRouter from './AppRouter.svelte';
import DueView from './DueView.svelte';
import NotFoundView from './NotFoundView.svelte';
import SettingsView from './SettingsView.svelte';
import WelcomeView from './WelcomeView.svelte';
import * as threatAddresses from '../threats/model';
import * as ismsModel from '../isms/model';
import * as riskAddresses from '../isms/risks';
import { PAYMENTS_2026_Q2, paymentsPractice, IDENTITY, SHOP, ORGANISATION } from '../test/sammIds';
import { NEW_ENTRY } from '../test/personIds';

const DUE = {
  items: [
    {
      kind: 'review' as const,
      lens: 'samm' as const,
      title: 'Payments 2026-Q4: Strategy & Metrics',
      address: '/samm/scope/payments/assessment/2026-q4/practice/sm',
      due: '2026-12-04',
    },
    {
      kind: 'deadline' as const,
      lens: 'incidents' as const,
      title: 'Unknown address',
      address: '/nowhere',
      due: '2026-12-05',
    },
  ],
};

describe('DueView', () => {
  it('lists the due entries with kind, link and date, and drops an address without a view', async () => {
    vi.spyOn(apiClient, 'getDue').mockResolvedValue(DUE);
    render(DueView);
    const list = await screen.findByTestId('due-list');
    expect(list.querySelectorAll('li')).toHaveLength(1);
    expect(screen.getByText('Review in SAMM')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open Payments 2026-Q4: Strategy & Metrics' }),
    ).toHaveAttribute('href', '/samm/scope/payments/assessment/2026-q4/practice/sm');
    expect(screen.getByText('December 4, 2026')).toBeInTheDocument();
  });

  it('keeps a daybook: overdue, today, this week and later, one day after the other', async () => {
    const day = (offset: number): string => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      const pad = (value: number) => String(value).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    };
    const entry = (title: string, address: string, due: string, lens: DueItem['lens']) => ({
      kind: 'deadline' as const,
      lens,
      title,
      address,
      due,
    });
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({
      items: [
        entry('Later one', `/samm/scope/${SHOP}`, day(20), 'isms'),
        entry('Overdue one', '/samm/scope/payments', day(-2), 'threat-models'),
        entry('Overdue two', `/samm/scope/${IDENTITY}`, day(-2), 'samm'),
        entry('Today one', `/samm/scope/${ORGANISATION}`, day(0), 'incidents'),
        entry('Week one', '/samm/scope/payments/assessment/2026-q4', day(3), 'samm'),
      ],
    });
    render(DueView);
    await screen.findByTestId('due-list');
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent?.trim()),
    ).toEqual(['Overdue', 'Today', 'This week', 'Later']);
    expect(screen.getAllByTestId('due-overdue')).toHaveLength(2);
    expect(screen.getAllByTestId('due-overdue')[0]).toHaveTextContent('2 days overdue');
    expect(screen.getByTestId('due-summary')).toHaveTextContent(
      '2 entries are overdue. 2 more are due this week.',
    );
    expect(screen.getByText('Due today')).toBeInTheDocument();
    expect(screen.getByText('Due in 3 days')).toBeInTheDocument();
    const overdue = screen.getByRole('region', { name: 'Overdue' });
    expect(overdue.querySelectorAll('.daybook__day')).toHaveLength(1);
  });

  it('shows the loading word until the list arrives', () => {
    vi.spyOn(apiClient, 'getDue').mockReturnValue(new Promise(() => {}));
    render(DueView);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('says when nothing is due', async () => {
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({ items: [] });
    render(DueView);
    expect(await screen.findByText('Nothing is due for you.')).toBeInTheDocument();
  });

  it('shows a refusal', async () => {
    vi.spyOn(apiClient, 'getDue').mockRejectedValue(new ApiError('FORBIDDEN', 403));
    render(DueView);
    expect(await findAlert()).toHaveTextContent('You have no right for this action.');
  });
});

describe('WelcomeView', () => {
  function prepare() {
    vi.spyOn(apiClient, 'getDirectoryMe').mockResolvedValue({
      name: 'Robin Newcomer',
      teams: ['payments'],
      informationText: 'Your entry is processed under Art. 6 (1) (b).',
    });
    vi.spyOn(apiClient, 'getCatalog').mockImplementation(async (catalog) => ({
      entries:
        catalog === 'team'
          ? [{ id: 'payments', name: 'Payments' }]
          : [{ id: 'assessor', name: 'Assessor' }],
    }));
    session.set({
      user: { pseudonym: null, name: 'Robin Newcomer' },
      rights: [],
      csrfToken: 't',
      firstLoginRequired: true,
    });
  }

  it('prefills the form, shows the information text and saves the entry', async () => {
    prepare();
    const put = vi
      .spyOn(apiClient, 'putDirectoryMe')
      .mockResolvedValue({ outcome: 'SAVED', pseudonym: NEW_ENTRY });
    const onnavigate = vi.fn();
    render(WelcomeView, { onnavigate });
    expect(await screen.findByTestId('welcome-name')).toHaveValue('Robin Newcomer');
    expect(screen.getByTestId('welcome-team')).toHaveValue('payments');
    expect(screen.getByTestId('welcome-information')).toHaveTextContent('Art. 6');
    await fireEvent.change(screen.getByTestId('welcome-role'), { target: { value: 'assessor' } });
    await fireEvent.click(screen.getByTestId('welcome-save'));
    await vi.waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/'));
    expect(put).toHaveBeenCalledWith({
      name: 'Robin Newcomer',
      team: 'payments',
      role: 'assessor',
    });
    expect(get(session)?.firstLoginRequired).toBe(false);
  });

  it('shows the field errors of a refused save', async () => {
    prepare();
    vi.spyOn(apiClient, 'putDirectoryMe').mockRejectedValue(
      new ApiError('VALIDATION', 422, [{ pointer: '/team', code: 'REFERENCE_NOT_FOUND' }]),
    );
    render(WelcomeView, { onnavigate: () => {} });
    await fireEvent.click(await screen.findByTestId('welcome-save'));
    expect(
      await screen.findByText('This reference leads nowhere. Check it or choose another.'),
    ).toBeInTheDocument();
  });

  it('shows any other refusal as a notice', async () => {
    prepare();
    vi.spyOn(apiClient, 'putDirectoryMe').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    render(WelcomeView, { onnavigate: () => {} });
    await fireEvent.click(await screen.findByTestId('welcome-save'));
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached');
  });

  it('shows a failed prefill', async () => {
    vi.spyOn(apiClient, 'getDirectoryMe').mockRejectedValue(new ApiError('NETWORK', 0));
    vi.spyOn(apiClient, 'getCatalog').mockResolvedValue({ entries: [] });
    render(WelcomeView, { onnavigate: () => {} });
    expect(await findAlert()).toHaveTextContent('No connection to Audit Notary');
  });
});

describe('NotFoundView', () => {
  it('says "Address not found" once, as the title of the page, and leads home (UA-066)', () => {
    render(NotFoundView);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Address not found');
    expect(screen.getByText('There is no view at this address.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Due' })).toHaveAttribute('href', '/');
  });

  it('draws the block under the title as an empty state that is no region named like the title (UA-066)', () => {
    render(NotFoundView);
    const block = screen.getByTestId('not-found');
    expect(block).toHaveClass('empty');
    expect(block.tagName).toBe('DIV');
    expect(block).not.toHaveAttribute('aria-label');
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.getAllByText('Address not found')).toHaveLength(1);
  });
});

describe('SettingsView', () => {
  it('leads to the page of the own entry', () => {
    render(SettingsView);
    expect(screen.getByTestId('settings-profile')).toHaveAttribute('href', '/settings/profile');
  });

  it('switches the theme and the language', async () => {
    const getMessages = vi
      .spyOn(apiClient, 'getMessages')
      .mockResolvedValue({ 'settings.title': 'Einstellungen' });
    render(SettingsView);
    await fireEvent.change(screen.getByTestId('theme-dark'));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('audit_notary_theme')).toBe('dark');
    await fireEvent.change(screen.getByTestId('language-de'));
    await vi.waitFor(() => expect(get(currentLocale)).toBe('de'));
    expect(getMessages).toHaveBeenCalledWith('de');
  });

  it('names each language in itself and gives the name its lang (UA-073)', () => {
    render(SettingsView);
    expect(screen.getByText('Deutsch')).toHaveAttribute('lang', 'de');
    expect(screen.getByText('English')).toHaveAttribute('lang', 'en');
    // The themes are words of the interface and carry no lang of their own.
    expect(screen.getByText('Dark')).not.toHaveAttribute('lang');
  });
});

describe('AppRouter', () => {
  it.each([
    ['/', 'due-view'],
    ['/welcome', 'welcome-view'],
    ['/settings', 'settings-view'],
    ['/settings/appearance', 'settings-view'],
    ['/samm/scope/payments/assessment/2026-q4/practice/sm', 'samm-view'],
    ['/threat-models', 'threat-models-view'],
    [threatAddresses.serviceAddress('payment-api'), 'threat-models-view'],
    [threatAddresses.newAddress('payment-api', 'stride'), 'threat-models-view'],
    [threatAddresses.modelAddress('payment-api', 'checkout-flow'), 'threat-models-view'],
    [threatAddresses.modelAddress('payment-api', 'checkout-flow', 'v1'), 'threat-models-view'],
    [threatAddresses.releaseAddress('payment-api', 'checkout-flow'), 'release-view'],
    ['/categories', 'documents-view'],
    ['/test-note', 'documents-view'],
    ['/test-note/new', 'documents-view'],
    ['/test-note/note/new', 'documents-view'],
    ['/test-note/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B', 'documents-view'],
    ['/test-note/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B?at=v1', 'documents-view'],
    ['/test-note/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B/release', 'release-view'],
    ['/isms', 'isms-view'],
    ['/isms/documents', 'isms-view'],
    ['/isms/new', 'isms-view'],
    ['/isms/policy', 'isms-view'],
    ['/isms/policy/new', 'isms-view'],
    ['/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2', 'isms-view'],
    ['/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2?at=v1', 'isms-view'],
    ['/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare', 'document-compare-view'],
    ['/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?from=v1&to=v2', 'document-compare-view'],
    ['/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/release', 'release-view'],
    [ismsModel.documentsAddress(), 'isms-view'],
    [ismsModel.newDocumentAddress(), 'isms-view'],
    ...ismsModel.DOCUMENT_KINDS.flatMap((kind): [string, string][] => [
      [ismsModel.documentsAddress(kind), 'isms-view'],
      [ismsModel.newDocumentAddress(kind), 'isms-view'],
      [ismsModel.documentAddress(kind, '01JZB1C3E5G7J9M1P3R5T7W9Y2', 'v1'), 'isms-view'],
      [ismsModel.compareAddress(kind, '01JZB1C3E5G7J9M1P3R5T7W9Y2'), 'document-compare-view'],
      [ismsModel.releaseAddress(kind, '01JZB1C3E5G7J9M1P3R5T7W9Y2'), 'release-view'],
    ]),
    [ismsModel.REGISTER_ADDRESS, 'risks-view'],
    [riskAddresses.newRiskAddress(), 'risks-view'],
    [riskAddresses.newRiskAddress(paymentsPractice(PAYMENTS_2026_Q2, 'sm')), 'risks-view'],
    [riskAddresses.riskAddress('R-018'), 'risks-view'],
    [riskAddresses.riskAddress('R-018', 'v1'), 'risks-view'],
    [riskAddresses.riskReleaseAddress('R-018'), 'release-view'],
    [riskAddresses.riskCompareAddress('R-004'), 'document-compare-view'],
    [riskAddresses.riskCompareAddress('R-004', 'v1', 'v2'), 'document-compare-view'],
    ['/catalogs/team', 'catalogs-view'],
    ['/catalogs/service/payment-api', 'catalogs-view'],
    ['/catalogs/service/new', 'catalogs-view'],
    ['/directory/import', 'import-view'],
    ['/directory/persons', 'persons-view'],
    ['/settings/profile', 'profile-view'],
    ['/settings/configuration', 'configuration-view'],
    ['/settings/configuration?at=d41c7a9', 'configuration-view'],
    ['/reports', 'reports-view'],
    ['/reports/samm-trend', 'samm-trend-view'],
    ['/reports/samm-trend?scope=payments', 'samm-trend-view'],
    ['/reports/samm-compare', 'samm-compare-view'],
    ['/reports/samm-compare?scope=payments&from=2025-q4&to=2026-q2', 'samm-compare-view'],
    ['/reports/threat-evaluation', 'threat-evaluation-view'],
    ['/reports/risk-register', 'risk-register-view'],
    ['/reports/risk-register?as-of=2026-03-01', 'risk-register-view'],
    // The generic address of the lens is no report: it means "no such report".
    ['/reports/trends', 'not-found-view'],
    ['/reports/samm-trend?scope=a&scope=b', 'not-found-view'],
    ['/nowhere/at/all/here/x', 'not-found-view'],
    ['/threat-models/service/payment-api/model/new/release', 'not-found-view'],
    // A type the ISMS does not have, and below a document `new`, which is the form of a new one and the id of none.
    ['/isms/foo', 'not-found-view'],
    ['/isms/foo/new', 'not-found-view'],
    ['/isms/foo/01JZB1C3E5G7J9M1P3R5T7W9Y2', 'not-found-view'],
    ['/isms/foo/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare', 'not-found-view'],
    ['/isms/foo/01JZB1C3E5G7J9M1P3R5T7W9Y2/release', 'not-found-view'],
    ['/isms/risks/r-018', 'not-found-view'],
    ['/isms/risks', 'not-found-view'],
    ['/isms/risks/r-018/release', 'not-found-view'],
    ['/isms/new/new', 'not-found-view'],
    ['/isms/new/release', 'not-found-view'],
    ['/isms/policy/new/release', 'not-found-view'],
    ['/isms/policy/new/compare', 'not-found-view'],
    // `new` below a risk is the form of a new one and the entry of none.
    ['/isms/risk/new/release', 'not-found-view'],
    ['/isms/risk/new/compare', 'not-found-view'],
    // The address a document of the ISMS had is read as the type `documents`, which the ISMS does not have.
    ['/isms/documents/new', 'not-found-view'],
    ['/isms/documents/new?kind=policy', 'not-found-view'],
    ['/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2', 'not-found-view'],
    ['/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2?at=v1', 'not-found-view'],
    ['/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare', 'not-found-view'],
    ['/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/release', 'not-found-view'],
    ['/isms/documents/new/release', 'not-found-view'],
    ['/isms/documents/new/compare', 'not-found-view'],
    // The address a document had under /categories is no address, and leads nowhere.
    ['/categories/test-note', 'not-found-view'],
    ['/categories/test-note/01JZ8W1E3G5J7M9P1R3T5X7Z9B', 'not-found-view'],
    ['/categories/test-note/new?kind=note', 'not-found-view'],
  ])('renders %s as %s', async (pathname, testId) => {
    vi.spyOn(apiClient, 'listCategories').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({ items: [] });
    vi.spyOn(apiClient, 'getDirectoryMe').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getCatalog').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getCatalogSchema').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getCatalogEntry').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getSammScopes').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getSammScope').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getReportsSummary').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getSammTrendReport').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getThreatEvaluation').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getThreatModelService').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getThreatModel').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getCategorySchema').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getRiskRegister').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getRiskList').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getRiskDraft').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getSammGaps').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'listDocuments').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getDocument').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'listRevisions').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'getDiffBetween').mockReturnValue(new Promise(() => {}));
    vi.spyOn(apiClient, 'subscribeEvents').mockReturnValue(() => {});
    const [path, search = ''] = pathname.split('?');
    render(AppRouter, { pathname: path, search: search ? `?${search}` : '', onnavigate: () => {} });
    expect(await screen.findByTestId(testId)).toBeInTheDocument();
    if (testId === 'not-found-view' && path.startsWith('/isms/')) {
      // The module answers before a view of the documents is drawn, and requests nothing.
      expect(screen.queryByTestId('isms-view')).toBeNull();
      expect(apiClient.listDocuments).not.toHaveBeenCalled();
      expect(apiClient.getDocument).not.toHaveBeenCalled();
    }
  });
});
