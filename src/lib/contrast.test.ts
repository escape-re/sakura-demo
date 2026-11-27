// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { blendOver, contrastRatio, parseHex, type Rgb } from './contrast';

/**
 * Guards the documented token pairs from `src/styles/index.css`.
 *
 * The ratios are computed from the CSS custom properties, so a palette change
 * that drops body text, links, buttons, the hero overlay or the focus ring
 * below WCAG AA fails here instead of slipping into the demo.
 */

const SOURCE_ROOT = resolve(process.cwd(), 'src');
const CSS = readFileSync(join(SOURCE_ROOT, 'styles', 'index.css'), 'utf8');
const HOME_SOURCE = readFileSync(join(SOURCE_ROOT, 'pages', 'HomePage.tsx'), 'utf8');

const TOKENS = new Map(
  [...CSS.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((match) => [
    (match[1] ?? '').toLowerCase(),
    match[2] ?? '',
  ]),
);

function token(name: string): string {
  const value = TOKENS.get(name);

  if (value === undefined) {
    throw new Error(`Missing design token --color-${name} in src/styles/index.css.`);
  }

  return value;
}

function ratio(foreground: string, background: string, alpha = 1): number {
  const backgroundRgb = parseHex(background);
  const foregroundRgb = parseHex(foreground);

  return contrastRatio(
    alpha === 1 ? foregroundRgb : blendOver(foregroundRgb, backgroundRgb, alpha),
    backgroundRgb,
  );
}

function ratioOver(foreground: string, background: Rgb, alpha: number): number {
  return contrastRatio(blendOver(parseHex(foreground), background, alpha), background);
}

/** Component sources (not tests) so the utility scan sees every text class. */
function componentSources(): string {
  return readdirSync(SOURCE_ROOT, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
    .map((file) => readFileSync(join(SOURCE_ROOT, file), 'utf8'))
    .join('\n');
}

const AA_TEXT = 4.5;
const AA_NON_TEXT = 3;

describe('documented token pairs', () => {
  const paper = token('paper');
  const raised = token('paper-raised');
  const ink = token('ink');
  const vermilion = token('vermilion');
  const vermilionInk = token('vermilion-ink');
  const hero = token('hero');
  const onVermilion = token('on-vermilion');

  const textPairs: ReadonlyArray<{
    readonly name: string;
    readonly foreground: string;
    readonly background: string;
    readonly alpha?: number;
  }> = [
    { name: 'ink on paper', foreground: ink, background: paper },
    { name: 'ink on paper-raised', foreground: ink, background: raised },
    { name: 'ink/80 on paper', foreground: ink, background: paper, alpha: 0.8 },
    { name: 'ink/80 on paper-raised', foreground: ink, background: raised, alpha: 0.8 },
    { name: 'ink/70 on paper', foreground: ink, background: paper, alpha: 0.7 },
    { name: 'ink/70 on paper-raised', foreground: ink, background: raised, alpha: 0.7 },
    { name: 'vermilion-ink on paper', foreground: vermilionInk, background: paper },
    { name: 'vermilion-ink on paper-raised', foreground: vermilionInk, background: raised },
    { name: 'on-vermilion on vermilion', foreground: onVermilion, background: vermilion },
    { name: 'paper on hero', foreground: paper, background: hero },
    { name: 'paper/90 on hero', foreground: paper, background: hero, alpha: 0.9 },
    { name: 'paper/80 on hero', foreground: paper, background: hero, alpha: 0.8 },
    { name: 'paper/70 on hero', foreground: paper, background: hero, alpha: 0.7 },
  ];

  it.each(textPairs)('$name reaches WCAG AA for text', ({ foreground, background, alpha }) => {
    expect(ratio(foreground, background, alpha ?? 1)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('keeps the brand fill colour usable for non-text controls and the focus ring', () => {
    expect(ratio(vermilion, paper)).toBeGreaterThanOrEqual(AA_NON_TEXT);
    expect(ratio(vermilion, raised)).toBeGreaterThanOrEqual(AA_NON_TEXT);
    expect(ratio(vermilion, hero)).toBeGreaterThanOrEqual(AA_NON_TEXT);
  });

  it('uses a dedicated vermilion text token instead of the fill colour on paper', () => {
    // The raw brand fill is below AA as small text on paper, which is why text
    // links and errors use the darker vermilion-ink token.
    expect(ratio(vermilion, paper)).toBeLessThan(AA_TEXT);
    expect(ratio(vermilion, raised)).toBeLessThan(AA_TEXT);
    expect(ratio(vermilionInk, paper)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe('opacity text utilities', () => {
  const paper = token('paper');
  const raised = token('paper-raised');
  const ink = token('ink');
  const hero = token('hero');
  const pageSource = componentSources();

  function usedAlphas(pattern: RegExp): number[] {
    return [...new Set([...pageSource.matchAll(pattern)].map((match) => Number(match[1])))];
  }

  it('keeps every text-ink opacity utility at AA on both paper surfaces', () => {
    const alphas = usedAlphas(/text-ink\/(\d+)/g);

    expect(alphas.length).toBeGreaterThan(0);

    for (const percent of alphas) {
      const alpha = percent / 100;

      expect(ratio(ink, paper, alpha), `text-ink/${percent} on paper`).toBeGreaterThanOrEqual(
        AA_TEXT,
      );
      expect(
        ratio(ink, raised, alpha),
        `text-ink/${percent} on paper-raised`,
      ).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it('keeps every text-paper opacity utility at AA over the hero overlay', () => {
    const overlayAlphas = [
      ...HOME_SOURCE.matchAll(/rgba\(19,\s*17,\s*16,\s*([0-9.]+)\)/g),
    ].map((match) => Number(match[1]));

    expect(overlayAlphas.length).toBeGreaterThan(0);

    const minOverlay = Math.min(...overlayAlphas);

    // The overlay sits on top of the photo. Pure white is the brightest pixel
    // it can cover, so that is the worst case for the light hero text.
    expect(minOverlay).toBeGreaterThanOrEqual(0.8);

    const worstBackground = blendOver(parseHex(hero), parseHex('#ffffff'), minOverlay);
    const alphas = usedAlphas(/text-paper\/(\d+)/g);

    expect(alphas.length).toBeGreaterThan(0);

    for (const percent of alphas) {
      expect(
        ratioOver(paper, worstBackground, percent / 100),
        `text-paper/${percent} over the hero overlay`,
      ).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });
});
