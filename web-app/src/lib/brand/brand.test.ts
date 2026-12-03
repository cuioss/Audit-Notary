import { render, screen } from '@testing-library/svelte';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import BrandMark from './BrandMark.svelte';
import MascotFigure, { MASCOT_POSES } from './MascotFigure.svelte';
import Wordmark from './Wordmark.svelte';
import { MARK_IS_PROVISIONAL } from './brand';

describe('brand', () => {
  it('renders the mark decorative beside the name, in colour by default', () => {
    render(Wordmark, { withTagline: true });
    expect(screen.getByText('Audit Notary')).toBeInTheDocument();
    expect(screen.getByText(/the Git server you already run/)).toBeInTheDocument();
    const mark = screen.getByTestId('brand-mark');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('data-rendering', 'colour');
  });

  it('names the mark when it stands alone', () => {
    render(Wordmark, { compact: true });
    expect(screen.getByRole('img', { name: 'Audit Notary' })).toBeInTheDocument();
  });

  it('offers the one-colour rendering', () => {
    render(BrandMark, { rendering: 'monochrome', size: 16, label: 'Audit Notary mark' });
    expect(screen.getByRole('img', { name: 'Audit Notary mark' })).toHaveAttribute('width', '16');
  });

  it('reduces to the seal alone at 16 pixels and keeps the page above', () => {
    render(BrandMark, { size: 16, label: 'small' });
    render(BrandMark, { size: 24, label: 'regular' });
    expect(screen.getByRole('img', { name: 'small' })).toHaveAttribute('data-variant', 'seal');
    expect(screen.getByRole('img', { name: 'regular' })).toHaveAttribute('data-variant', 'page');
  });

  it('shows the accepted notary in every pose, decorative, and records the mark as provisional', () => {
    for (const pose of MASCOT_POSES) {
      const { container, unmount } = render(MascotFigure, { pose });
      const image = container.querySelector('img');
      expect(image).not.toBeNull();
      expect(image).toHaveAttribute('alt', '');
      expect(image).toHaveAttribute('data-pose', pose);
      unmount();
    }
    expect(MARK_IS_PROVISIONAL).toBe(true);
  });

  it('serves the mascot as WebP with the PNG as the fallback, and keeps its place by its size', () => {
    const { container } = render(MascotFigure, { pose: 'welcome' });
    const source = container.querySelector('picture > source');
    const image = container.querySelector('picture > img');
    expect(source).toHaveAttribute('type', 'image/webp');
    expect(source?.getAttribute('srcset')).toMatch(/mascot-notary\.webp$/);
    expect(image?.getAttribute('src')).toMatch(/mascot-notary\.png$/);
    expect(image).toHaveAttribute('width', '384');
    expect(image).toHaveAttribute('height', '576');
    expect(image).toHaveAttribute('decoding', 'async');
  });
});

/** The size in pixels a PNG states in its header chunk. */
function pngSize(file: Buffer): [number, number] {
  expect(file.subarray(12, 16).toString('latin1')).toBe('IHDR');
  return [file.readUInt32BE(16), file.readUInt32BE(20)];
}

/** The size in pixels a WebP states in its first chunk: the extended (VP8X) or the lossless (VP8L) form. */
function webpSize(file: Buffer): [number, number] {
  const chunk = file.subarray(12, 16).toString('latin1');
  if (chunk === 'VP8X') {
    return [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1];
  }
  expect(chunk).toBe('VP8L');
  const bits = file.readUInt32LE(21);
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
}

describe('mascot image files', () => {
  const png = fs.readFileSync(path.resolve(__dirname, 'mascot-notary.png'));
  const webp = fs.readFileSync(path.resolve(__dirname, 'mascot-notary.webp'));

  it('ships a WebP of the same size as the PNG it was converted from', () => {
    expect(webp.subarray(0, 4).toString('latin1')).toBe('RIFF');
    expect(webp.subarray(8, 12).toString('latin1')).toBe('WEBP');
    expect(webpSize(webp)).toEqual(pngSize(png));
    expect(pngSize(png)).toEqual([384, 576]);
  });

  it('keeps the WebP well below the PNG', () => {
    expect(webp.length).toBeLessThan(png.length / 3);
  });
});
