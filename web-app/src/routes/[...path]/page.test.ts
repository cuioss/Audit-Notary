import { render } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Page from './+page.svelte';

/**
 * The route stub (AUN-WEB-3) hands the router's navigations to SvelteKit's `goto` with the options SvelteKit 3 takes:
 * `replace` for the history and `reset: false` for a navigation that keeps the focus, never the removed `keepFocus` or
 * `replaceState`.
 */
const stub = vi.hoisted(() => ({
  goto: vi.fn(() => Promise.resolve()),
  onnavigate: undefined as
    | ((href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void)
    | undefined,
  pathname: undefined as string | undefined,
  search: undefined as string | undefined,
}));

vi.mock('$app/navigation', () => ({ goto: stub.goto }));

vi.mock('$app/state', () => ({
  page: { url: new URL('http://localhost/categories/test-note?at=v1') },
}));

// The router stands in as a component function that keeps the props it is given.
vi.mock('../../lib/views/AppRouter.svelte', () => ({
  default: (
    _anchor: unknown,
    props: {
      pathname: string;
      search: string;
      onnavigate: (href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void;
    },
  ) => {
    stub.pathname = props.pathname;
    stub.search = props.search;
    stub.onnavigate = props.onnavigate;
  },
}));

/** @returns the options of the last call of `goto` */
function lastOptions(): Record<string, unknown> {
  const call = stub.goto.mock.calls.at(-1) as unknown as [string, Record<string, unknown>];
  return call[1];
}

describe('the route stub', () => {
  beforeEach(() => {
    stub.goto.mockClear();
    stub.onnavigate = undefined;
    render(Page);
  });

  it('gives the router the address of the page', () => {
    expect(stub.pathname).toBe('/categories/test-note');
    expect(stub.search).toBe('?at=v1');
  });

  it('opens an address without a reset option when nothing is asked', () => {
    stub.onnavigate!('/categories');
    expect(stub.goto).toHaveBeenCalledTimes(1);
    expect(stub.goto).toHaveBeenCalledWith('/categories', { replace: undefined });
    expect(lastOptions()).not.toHaveProperty('reset');
  });

  it('passes replace when the address takes the place of the current one', () => {
    stub.onnavigate!('/categories/test-note', { replace: true });
    expect(stub.goto).toHaveBeenCalledWith('/categories/test-note', { replace: true });
  });

  it('turns off the reset of SvelteKit when the focus is to be kept', () => {
    stub.onnavigate!('/categories/test-note?at=v1', { keepFocus: true });
    expect(stub.goto).toHaveBeenCalledWith('/categories/test-note?at=v1', {
      replace: undefined,
      reset: false,
    });
  });

  it('never uses the option names that goto no longer takes', () => {
    stub.onnavigate!('/a');
    stub.onnavigate!('/b', { replace: true });
    stub.onnavigate!('/c', { keepFocus: true });
    for (const call of stub.goto.mock.calls as unknown as [string, Record<string, unknown>][]) {
      expect(call[1]).not.toHaveProperty('keepFocus');
      expect(call[1]).not.toHaveProperty('replaceState');
    }
  });
});
