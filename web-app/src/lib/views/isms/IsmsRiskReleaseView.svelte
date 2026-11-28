<script lang="ts">
  import type { ApiError } from '../../api/errors';
  import { t } from '../../i18n';
  import { REGISTER_ADDRESS } from '../../isms/model';
  import { ISMS_RISKS, idOf, riskAddress, riskReleaseAddress } from '../../isms/risks';
  import DocumentReleaseView, { type DocumentLens } from '../documents/DocumentReleaseView.svelte';
  import type { ReleaseRefusal } from '../documents/ReleaseFlow.svelte';

  /**
   * The review and release of a risk (UC-ISMS-2; AUN-WEB-6): the address `/isms/risks/{entry}/release`. The page is the
   * generic one (`DocumentReleaseView` over `ReleaseFlow`: the diff against the last release, the step-up, the seal), drawn on
   * the addresses of the register. A risk is released more than once, so the diff is the change since the last release.
   *
   * One refusal is a risk's own: the release of a risk made from a threat is refused while the threat model does not name it
   * yet (`TRANSFER_PENDING`, PROVISIONAL), told here in the words of the register; every other refusal is `ReleaseFlow`'s.
   */
  interface Props {
    /** The values of the address: `entry`. */
    params: Record<string, string>;
  }

  let { params }: Props = $props();

  /** @returns the refusal of a release that the register tells itself, `null` for every other */
  function explain(error: ApiError): ReleaseRefusal | null {
    return error.outcome === 'TRANSFER_PENDING'
      ? {
          tone: 'attention',
          key: 'isms.risk.release.transfer-pending',
          body: $t('isms.risk.release.transfer-pending.body'),
        }
      : null;
  }

  let id = $derived(idOf(params.entry));
  let lens: DocumentLens = $derived({
    category: ISMS_RISKS,
    document: id,
    documentAddress: riskAddress(id),
    releaseAddress: riskReleaseAddress(id),
    crumbs: [{ label: $t('isms.register.title'), href: REGISTER_ADDRESS }],
    shortLabels: true,
    words: {
      back: 'isms.risk.release.back',
      open: 'isms.risk.release.open',
      fact: 'isms.risk.release.fact',
      releasedMeanwhile: 'isms.risk.release.released-meanwhile',
    },
    explain,
  });
</script>

<DocumentReleaseView params={{}} {lens} />
