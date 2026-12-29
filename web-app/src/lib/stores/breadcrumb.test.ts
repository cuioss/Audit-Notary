import { get } from 'svelte/store';
import { describe, expect, it } from 'vitest';
import { breadcrumb } from './breadcrumb';

describe('breadcrumb', () => {
  it('starts empty and holds the path a view sets', () => {
    expect(get(breadcrumb)).toEqual([]);
    breadcrumb.set([{ label: 'Payments', href: '/samm/scope/payments' }]);
    expect(get(breadcrumb)).toEqual([{ label: 'Payments', href: '/samm/scope/payments' }]);
    breadcrumb.set([]);
  });

  it('replaces the whole path with the next one a view sets, each step under its own address', () => {
    breadcrumb.set([
      { label: 'Payments', href: '/samm/scope/payments' },
      { label: '2026 Q4', href: '/samm/scope/payments/assessment/2026-q4' },
    ]);
    breadcrumb.set([{ label: '2026 Q4', href: '/samm/scope/payments/assessment/2026-q4' }]);
    const path = get(breadcrumb);
    expect(path).toEqual([{ label: '2026 Q4', href: '/samm/scope/payments/assessment/2026-q4' }]);
    expect(new Set(path.map((step) => step.href)).size).toBe(path.length);
    breadcrumb.set([]);
  });
});
