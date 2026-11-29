/**
 * An expired repository as the start page shows it (UC-OPS-4, AUN-DP-4; rest-api.adoc, Expired Repositories): its alias, the
 * retention that ended, what the retention counts from, and the confirmation of its deletion.
 */
import type { DueItem } from '../api/types';
import { formatDate } from '../format';
import { periodWords } from './period';

/** An item of the Due list that is the end of a retention: the members the contract names are all there. */
export interface ExpiredItem extends DueItem {
  kind: 'expired';
  repository: string;
  retention: string;
  basis: 'YEAR_END' | 'CREATION';
  startedOn: string;
}

/**
 * @param item an item of the Due list
 * @returns whether it is the end of a retention, with every member the page words it with
 */
export function isExpired(item: DueItem): item is ExpiredItem {
  return (
    item.kind === 'expired' &&
    typeof item.repository === 'string' &&
    typeof item.retention === 'string' &&
    (item.basis === 'YEAR_END' || item.basis === 'CREATION') &&
    typeof item.startedOn === 'string'
  );
}

/**
 * @param item an expired repository
 * @param locale the language
 * @param t the translation function
 * @returns the retention and what it counts from, in words: "Kept for 7 years from the end of 2018."
 */
export function retentionWords(
  item: ExpiredItem,
  locale: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const period =
    periodWords(item.retention, locale, t('configuration.period.unlimited')) ?? item.retention;
  return item.basis === 'YEAR_END'
    ? t('expired.retention.year-end', { period, year: item.startedOn.slice(0, 4) })
    : t('expired.retention.creation', { period, date: formatDate(item.startedOn, locale, 'long') });
}

/**
 * The key under which the repository whose deletion was confirmed is kept across the detour to the identity provider
 * (PROVISIONAL: to be replaced by the pending action of Token Sheriff `token-sheriff-session`, SESSION-8, ADR-0004).
 */
const DELETION_KEY = 'audit_notary_deletion_pending';

/**
 * Keeps the repository the person asked to delete while the app leaves for the confirmation of their identity, which keeps
 * nothing of the page (PROVISIONAL, as `StepUpHandler`: to be replaced by the pending action of Token Sheriff, SESSION-8), so
 * that the question is asked again on the return, with the note that one act finishes it. Nothing is deleted by the return.
 *
 * @param alias the repository alias
 */
export function rememberDeletion(alias: string): void {
  try {
    window.sessionStorage.setItem(DELETION_KEY, alias);
  } catch {
    // Storage refused: the person finds the repository on the list and asks again.
  }
}

/**
 * @returns the alias that was kept before the detour, `null` for none; the note is used up
 */
export function takeDeletion(): string | null {
  try {
    const kept = window.sessionStorage.getItem(DELETION_KEY);
    window.sessionStorage.removeItem(DELETION_KEY);
    return kept;
  } catch {
    return null;
  }
}
