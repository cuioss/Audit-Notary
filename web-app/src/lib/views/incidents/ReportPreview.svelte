<script lang="ts">
  import { untrack } from 'svelte';
  import AsciiDocView from '../../forms/AsciiDocView.svelte';
  import Notice from '../../components/Notice.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey } from '../../api/errors';
  import type { IncidentReport } from '../../api/types';
  import { createFormServices, provideFormServices } from '../../forms/services';
  import { reportSections } from '../../incidents/report';
  import { formatDateTime } from '../../format';
  import { currentLocale, hasMessage, t } from '../../i18n';

  /**
   * The generated report of an incident, read on the page and never downloaded (UC-IR-3, AUN-IR-1): the working state's
   * preview from the saved data, or the report a release committed. The AsciiDoc is the server's; each section is rendered
   * by the server on its own (the request is limited to 65,536 bytes) and drawn with the app's own elements. The report is
   * written in the content language recorded with the incident, which the server answers as `language`; the preview names
   * that language and each section carries it as `lang`, so assistive technology reads the report in its language (WCAG 2.2
   * SC 3.1.2 Language of Parts, https://www.w3.org/TR/WCAG22/#language-of-parts). A section the server cannot render
   * stands as its source; that it is not formatted is said once for the preview, above the sections, and not in each of
   * them.
   */
  interface Props {
    /** The year of the incident. */
    year: string;
    /** The incident's document id. */
    incident: string;
    /** The revision the incident is read at, if any. */
    at?: string;
    /** A text that changes whenever the saved state does, so the preview is read again: the incident's last save. */
    stamp: string;
  }

  let { year, incident, at, stamp }: Props = $props();

  // The renders of the sections share one set of lookups for the preview's life.
  provideFormServices(createFormServices());

  let report = $state<IncidentReport | null>(null);
  let failure = $state<string | null>(null);
  let latest = 0;

  $effect(() => {
    void stamp;
    const read = ++latest;
    untrack(() => {
      failure = null;
    });
    apiClient
      .getIncidentReport(year, incident, at)
      .then((answer) => {
        if (read === latest) report = answer;
      })
      .catch((error) => {
        if (read === latest) failure = errorMessageKey(error);
      });
  });

  let sections = $derived(report ? reportSections(report.adoc) : []);
  /** The sections that stand as their source because no rendering can be had, by their keys, as each view reports it. */
  let unrendered = $state<Record<string, boolean>>({});
  /** Whether a section now in the preview stands as its source: the preview then says once that it is not formatted. */
  let plain = $derived(sections.some((section) => unrendered[section.key] === true));

  /**
   * @param language the report's language
   * @param translate the translation function
   * @returns the name of the language in the interface's language; a language the catalogue does not name is its code
   */
  function languageName(language: string, translate: (key: string) => string): string {
    const key = `incidents.report.language-name.${language}`;
    return hasMessage(key) ? translate(key) : language;
  }
</script>

<div class="report" data-testid="report-preview">
  {#if failure}
    <Notice tone="danger" title={$t(failure)} live />
  {:else if report === null}
    <p class="meta">{$t('common.loading')}</p>
  {:else}
    <p class="meta" data-testid="report-source">
      {$t(`incidents.report.source.${report.source}`, {
        when: formatDateTime(report.asOf, $currentLocale),
      })}
    </p>
    <p class="meta" data-testid="report-language">
      {$t('incidents.report.language', { language: languageName(report.language, $t) })}
    </p>
    {#if plain}
      <!-- The note is the interface's and stands outside the sections, so it carries no language of the report. -->
      <p class="meta" data-testid="report-not-rendered">{$t('form.preview.not-rendered')}</p>
    {/if}
    {#each sections as section (section.key)}
      <!-- The report keeps its own language in both interfaces, so its text carries it (visual-design.adoc, The Incident
           Reports). A section that cannot be rendered shows its source without a note of its own: the preview says it once. -->
      <section class="report__section" lang={report.language} data-testid="report-section">
        <AsciiDocView
          source={section.source}
          fallback
          quiet
          onoutcome={(flag) => (unrendered[section.key] = flag)}
        />
      </section>
    {/each}
  {/if}
</div>

<style>
  .report {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .report__section {
    padding-block-start: var(--space-3);
    border-block-start: 1px solid var(--color-border);
    overflow-wrap: anywhere;
  }
</style>
