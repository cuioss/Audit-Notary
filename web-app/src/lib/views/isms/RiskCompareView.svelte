<script lang="ts">
  import { t } from '../../i18n';
  import { REGISTER_ADDRESS, REGISTER_REPOSITORY } from '../../isms/model';
  import { idOf, riskAddress, riskCompareAddress } from '../../isms/risks';
  import DocumentCompareView, { type CompareLens } from './DocumentCompareView.svelte';

  /**
   * The comparison of two releases of a risk (UC-ISMS-2, `/isms/risks/{entry}/compare?from=&to=`): the page of the documents
   * of `isms-core`, on the addresses and in the repository of the register. A risk is released more than once and every
   * earlier release stays comparable, so the pickers offer its releases, the later side may be the current state, and the
   * page only reads.
   */
  interface Props {
    /** The values of the address: `entry`. */
    params: Record<string, string>;
    /** The admitted query of the address: `from` and `to`. */
    query?: Record<string, string>;
  }

  let { params, query = {} }: Props = $props();

  let lens: CompareLens = $derived({
    repository: REGISTER_REPOSITORY,
    document: idOf(params.entry),
    documentAddress: riskAddress,
    compareAddress: riskCompareAddress,
    crumb: () => ({ label: $t('isms.register.title'), href: REGISTER_ADDRESS }),
  });
</script>

<DocumentCompareView params={{}} {query} {lens} />
