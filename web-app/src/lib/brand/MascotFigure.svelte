<script lang="ts" module>
  /** The poses of the notary mascot (doc/concepts/brand.adoc, The Mascot). */
  export const MASCOT_POSES = ['welcome', 'at-work', 'done'] as const;
  /** A pose. */
  export type MascotPose = (typeof MASCOT_POSES)[number];

  /** One delivered image: the WebP the browser takes, the PNG it falls back to, and their size in pixels. */
  export interface MascotImage {
    webp: string;
    png: string;
    width: number;
    height: number;
  }
</script>

<script lang="ts">
  import notaryPng from './mascot-notary.png';
  import notaryWebp from './mascot-notary.webp';

  /**
   * The place of the mascot on calm surfaces: login, empty states, a finished release.
   *
   * The notary bear, accepted by the owner (brand.adoc, The Mascot), serves every pose until pose-specific images
   * are made. The image is decorative: the surface around it carries the words. It is served as WebP, with the PNG it
   * was converted from as the fallback, and carries its size, so its place is kept before it is decoded.
   */
  interface Props {
    /** The pose. */
    pose: MascotPose;
  }

  let { pose }: Props = $props();

  const NOTARY: MascotImage = { webp: notaryWebp, png: notaryPng, width: 384, height: 576 };

  /** The delivered images per pose; one accepted image for all of them so far. */
  const DELIVERED: Partial<Record<MascotPose, MascotImage>> = {
    welcome: NOTARY,
    'at-work': NOTARY,
    done: NOTARY,
  };

  let image = $derived(DELIVERED[pose]);
</script>

{#if image}
  <picture>
    <source type="image/webp" srcset={image.webp} />
    <img
      class="mascot"
      src={image.png}
      width={image.width}
      height={image.height}
      decoding="async"
      alt=""
      data-pose={pose}
    />
  </picture>
{/if}

<style>
  .mascot {
    max-inline-size: 12rem;
    block-size: auto;
  }
</style>
