import { render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Compatibility } from '../../api/types';
import { currentLocale, messagesStore } from '../../i18n';
import { mockMessages } from '../../test/scenarioFetch';
import CompatibilityReport from './CompatibilityReport.svelte';

/**
 * The report of the documents that would fail a draft (UC-KND-4): the ones that are not released apart from the released
 * ones, a document of a repository the person may not read counted and never named, a report longer than its list, and a
 * document type that is new.
 */
beforeEach(() => {
  currentLocale.set('en');
  messagesStore.set(mockMessages('en'));
});

afterEach(() => messagesStore.set({}));

const REPORT: Compatibility = {
  category: 'test-note',
  draft: { at: '2026-11-25T17:20:00Z' },
  base: '6d1e8b3',
  kinds: [
    {
      id: 'note',
      repository: 'test-notes',
      checked: 9,
      failing: [
        {
          id: 'A1',
          title: 'Access review cadence',
          state: 'in-review',
          version: 2,
          address: '/categories/test-note/A1',
          errors: [
            { part: 'data', pointer: '/status', code: 'ENUM' },
            { part: 'data', pointer: '/noted', code: 'FORMAT' },
          ],
        },
        {
          id: 'A2',
          title: null,
          address: null,
          errors: [{ part: 'data', pointer: '/status', code: 'FROM_THE_FUTURE' }],
        },
      ],
      failingTotal: 5,
      released: [],
      releasedTotal: 0,
    },
    {
      id: 'minutes',
      repository: 'm',
      checked: 0,
      failing: [],
      failingTotal: 0,
      released: [],
      releasedTotal: 0,
    },
    {
      id: 'plain',
      repository: 'p',
      checked: 3,
      failing: [],
      failingTotal: 0,
      released: [],
      releasedTotal: 0,
    },
  ],
};

function show(report: Compatibility = REPORT) {
  render(CompatibilityReport, {
    report,
    kindName: (kind) => `<${kind}>`,
    fieldName: (kind, pointer) => `${kind}${pointer}`,
  });
}

describe('the report of the documents that would fail', () => {
  it('names a document by its title with its state and what does not fit, in the words of the form', () => {
    show();
    const row = screen.getByTestId('compat-document-A1');
    expect(within(row).getByRole('link', { name: 'Access review cadence' })).toHaveAttribute(
      'href',
      '/categories/test-note/A1',
    );
    expect(row).toHaveTextContent('In review');
    expect(row).toHaveTextContent('Version 2');
    expect(row).toHaveTextContent('note/status: Choose one of the offered values.');
    // A code the catalogue does not know reads as an invalid value.
    expect(screen.getByTestId('compat-document-A2')).toHaveTextContent('This value is not valid.');
  });

  it('counts a document of a repository the person may not read and never names it', () => {
    show();
    const hidden = screen.getByTestId('compat-document-A2');
    expect(hidden).toHaveTextContent('A document of a repository you may not read');
    expect(within(hidden).queryByRole('link')).not.toBeInTheDocument();
  });

  it('says how many are shown of how many there are', () => {
    show();
    expect(screen.getByTestId('compat-more-note-failing')).toHaveTextContent('Showing 2 of 5.');
    expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent(
      '5 documents that are not released would not fit',
    );
  });

  it('tells a new document type and a document type whose every document fits', () => {
    show();
    expect(screen.getByTestId('compat-kind-minutes')).toHaveTextContent(
      'A new document type: no document yet.',
    );
    expect(screen.getByTestId('compat-fine-plain')).toHaveTextContent(
      'Every saved document fits the new fields.',
    );
    expect(screen.queryByTestId('compat-fine-minutes')).not.toBeInTheDocument();
  });

  it('shows a state that is no workflow state as it is, and a document without a state or a version', () => {
    show({
      ...REPORT,
      kinds: [
        {
          ...REPORT.kinds[0],
          failing: [
            { id: 'B1', title: 'B', state: 'strange', address: '/x', errors: [] },
            { id: 'B2', title: 'C', address: '/y', errors: [] },
          ],
          failingTotal: 2,
        },
      ],
    });
    expect(screen.getByTestId('compat-document-B1')).toHaveTextContent('strange');
    expect(screen.getByTestId('compat-document-B2')).not.toHaveTextContent('Version');
    expect(screen.queryByTestId('compat-more-note-failing')).not.toBeInTheDocument();
  });
});
