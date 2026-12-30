import { COLOR_NAMES, type ColorName, PALETTE } from "@wardrobe/schemas";

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): Rgb | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

const PALETTE_RGB: { name: ColorName; rgb: Rgb }[] = COLOR_NAMES.map((name) => ({
  name,
  rgb: parseHex(PALETTE[name]) ?? { r: 128, g: 128, b: 128 },
}));

/**
 * Perceptual "redmean" RGB distance (low-cost approximation of CIELAB, 0 tokens).
 * Keeps navy vs black, cream vs white, and olive vs green cleanly separated.
 */
function redmeanDistSq(a: Rgb, b: Rgb): number {
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
}

export function nearestPaletteColor(hex: string): ColorName | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  let best: ColorName = "grey";
  let bestDist = Number.POSITIVE_INFINITY;
  for (const entry of PALETTE_RGB) {
    const d = redmeanDistSq(rgb, entry.rgb);
    if (d < bestDist) {
      bestDist = d;
      best = entry.name;
    }
  }
  return best;
}

export function mapHexesToPaletteColors(hexes: string[]): ColorName[] {
  const seen = new Set<ColorName>();
  const out: ColorName[] = [];
  for (const hex of hexes) {
    const name = nearestPaletteColor(hex);
    if (name && !seen.has(name)) {
      seen.add(name);
      out.push(name);
    }
    if (out.length >= 3) break;
  }
  return out;
}
