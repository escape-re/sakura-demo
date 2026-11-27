/**
 * WCAG 2.1 relative-luminance and contrast-ratio helpers.
 *
 * The accessibility ticket documents the site's token pairs as ratios, so the
 * numbers are computed from the same colours the build uses instead of being
 * copied into prose. Colours are handled as 8-bit sRGB triples; alpha is
 * composited first because the UI uses `text-ink/70`-style opacity utilities.
 */

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

const HEX_PATTERN = /^#([0-9a-f]{6})$/i;

/** Parses `#rrggbb` into an sRGB triple. */
export function parseHex(hex: string): Rgb {
  const match = HEX_PATTERN.exec(hex);

  if (match === null) {
    throw new Error(`Expected a #rrggbb colour, got "${hex}".`);
  }

  const value = Number.parseInt(match[1] ?? '', 16);

  return {
    r: (value >> 16) & 0xff,
    g: (value >> 8) & 0xff,
    b: value & 0xff,
  };
}

function channelToLinear(channel: number): number {
  const value = channel / 255;

  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of an opaque sRGB colour. */
export function relativeLuminance(color: Rgb): number {
  return (
    0.2126 * channelToLinear(color.r) +
    0.7152 * channelToLinear(color.g) +
    0.0722 * channelToLinear(color.b)
  );
}

/** Composites a foreground colour over an opaque background colour. */
export function blendOver(foreground: Rgb, background: Rgb, alpha: number): Rgb {
  const clamped = Math.min(1, Math.max(0, alpha));
  const mix = (front: number, back: number): number =>
    Math.round(front * clamped + back * (1 - clamped));

  return {
    r: mix(foreground.r, background.r),
    g: mix(foreground.g, background.g),
    b: mix(foreground.b, background.b),
  };
}

/** WCAG contrast ratio between two opaque colours, from 1 to 21. */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}
