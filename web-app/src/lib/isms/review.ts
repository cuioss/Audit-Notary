/**
 * The review date of an ISMS document or risk as its sheet words it (rest-api.adoc, Decided Provisionally, point 80): a fact
 * under the title, never a coloured mark.
 */
import type { DocumentRead } from '../api/types';
import { formatDate } from '../format';
import type { Translate } from '../documents/saveLabel';
import { reviewOf } from './model';

/**
 * @param doc the document as read, `null` while it is read
 * @param t the translation
 * @param locale the language of the dates
 * @param now the present
 * @returns the fact "Review due" with the date in words, as the facts of a sheet take it; none for a document without a
 * review date. An earlier state shows the date it held, with no standing: its date says nothing about today.
 */
export function reviewFacts(
  doc: DocumentRead | null,
  t: Translate,
  locale: string,
  now: Date,
): { term: string; value: string }[] {
  if (!doc) return [];
  const value = doc.parts[Object.keys(doc.parts)[0] ?? 'data']?.value as
    Record<string, unknown> | undefined;
  const review = reviewOf(value?.['review-due'], now);
  if (!review) return [];
  const date = formatDate(review.date, locale);
  const text =
    doc.at !== undefined
      ? date
      : review.standing === 'overdue'
        ? t('isms.review.overdue', { date, count: -review.days })
        : review.standing === 'due-soon'
          ? t('isms.review.soon', { date, count: review.days })
          : date;
  return [{ term: t('isms.fact.review'), value: text }];
}
